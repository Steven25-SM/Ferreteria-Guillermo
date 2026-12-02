package com.ferreteriaguillermo.analytics;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminAnalyticsController {
    private static final ZoneId STORE_ZONE = ZoneId.of("America/Lima");
    private static final String SOLD_LINES = """
        WITH sold_lines AS (
            SELECT 'LOCAL'::text AS channel, s.id::text AS transaction_id,
                   s.created_at AS sold_at, si.product_id, si.quantity, si.unit_price
              FROM sale_items si
              JOIN sales s ON s.id = si.sale_id
            UNION ALL
            SELECT 'WEB'::text AS channel, o.id::text AS transaction_id,
                   COALESCE(o.verified_at, o.created_at) AS sold_at, oi.product_id, oi.quantity, oi.unit_price
              FROM order_items oi
              JOIN orders o ON o.id = oi.order_id
             WHERE o.status IN ('PAID', 'COMPLETED', 'DELIVERED')
        ), month_lines AS (
            SELECT *, (sold_at AT TIME ZONE 'America/Lima')::date AS sold_day
              FROM sold_lines
        )
        """;

    private final JdbcTemplate db;

    public AdminAnalyticsController(JdbcTemplate db) {
        this.db = db;
    }

    public record DailySales(LocalDate date, int unitsSold, BigDecimal revenue, int transactions) {}
    public record TopProduct(Long productId, String name, String imageUrl, int unitsSold, BigDecimal revenue) {}
    public record Overview(String month, BigDecimal revenue, int unitsSold, int transactions,
                           BigDecimal averageTicket, List<DailySales> dailySales,
                           List<TopProduct> topProducts) {}
    public record ProductSaleMovement(Long movementId, LocalDate date, OffsetDateTime soldAt,
                                      int quantity, Integer stockBefore, Integer stockAfter,
                                      String channel, Long orderId, Long saleId) {}
    public record ProductSales(Long productId, String month, List<ProductSaleMovement> movements) {}

    @GetMapping("/analytics/overview")
    public Overview overview(@RequestParam(required = false) String month) {
        YearMonth selected = parseMonth(month);
        LocalDate start = selected.atDay(1);
        LocalDate end = selected.plusMonths(1).atDay(1);

        List<DailySales> daily = db.query(SOLD_LINES + """
            SELECT sold_day AS day,
                   COALESCE(SUM(quantity), 0)::int AS units_sold,
                   COALESCE(SUM(quantity * unit_price), 0)::numeric(14,2) AS revenue,
                   COUNT(DISTINCT channel || ':' || transaction_id)::int AS transactions
              FROM month_lines
             WHERE sold_day >= ? AND sold_day < ?
             GROUP BY sold_day
             ORDER BY sold_day
            """, (rs, rowNum) -> mapDaily(rs), start, end);

        BigDecimal revenue = daily.stream().map(DailySales::revenue)
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        int units = daily.stream().mapToInt(DailySales::unitsSold).sum();
        int transactions = daily.stream().mapToInt(DailySales::transactions).sum();
        BigDecimal average = transactions == 0 ? BigDecimal.ZERO.setScale(2)
                : revenue.divide(BigDecimal.valueOf(transactions), 2, RoundingMode.HALF_UP);

        List<TopProduct> top = db.query(SOLD_LINES + """
            SELECT p.id AS product_id, p.name, p.image_url,
                   COALESCE(SUM(ml.quantity), 0)::int AS units_sold,
                   COALESCE(SUM(ml.quantity * ml.unit_price), 0)::numeric(14,2) AS revenue
              FROM month_lines ml
              JOIN products p ON p.id = ml.product_id
             WHERE ml.sold_day >= ? AND ml.sold_day < ?
             GROUP BY p.id, p.name, p.image_url
             ORDER BY units_sold DESC, revenue DESC, p.name
             LIMIT 5
            """, (rs, rowNum) -> new TopProduct(
                rs.getLong("product_id"), rs.getString("name"), rs.getString("image_url"),
                rs.getInt("units_sold"), rs.getBigDecimal("revenue")), start, end);

        return new Overview(selected.toString(), revenue, units, transactions, average, daily, top);
    }

    @GetMapping("/inventory/product-sales/{productId}")
    public ProductSales productSales(@PathVariable Long productId,
                                     @RequestParam(required = false) String month) {
        if (productId == null || productId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Producto inválido");
        }
        YearMonth selected = parseMonth(month);
        LocalDate start = selected.atDay(1);
        LocalDate end = selected.plusMonths(1).atDay(1);

        List<ProductSaleMovement> movements = db.query("""
            WITH all_movements AS (
                SELECT sm.id AS movement_id,
                       sm.product_id,
                       sm.type,
                       sm.quantity,
                       COALESCE(
                           CASE WHEN sm.source_type = 'WEB_ORDER' THEN COALESCE(o.verified_at, o.created_at) END,
                           CASE WHEN sm.source_type = 'LOCAL_SALE' THEN s.created_at END,
                           sm.created_at
                       ) AS effective_at,
                       sm.stock_before,
                       sm.stock_after,
                       sm.source_type,
                       sm.source_id,
                       sm.reason
                  FROM stock_movements sm
                  LEFT JOIN orders o ON sm.source_type = 'WEB_ORDER' AND sm.source_id = o.id
                  LEFT JOIN sales s ON sm.source_type = 'LOCAL_SALE' AND sm.source_id = s.id
                 WHERE sm.product_id = ?
            ), resolved_movements AS (
                SELECT movement.*,
                       COALESCE(movement.stock_after, inventory.quantity - COALESCE(
                           SUM(CASE WHEN movement.type = 'IN' THEN movement.quantity ELSE -movement.quantity END)
                           OVER (PARTITION BY movement.product_id
                                 ORDER BY movement.effective_at DESC, movement.movement_id DESC
                                 ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0
                       )) AS reconstructed_stock_after
                  FROM all_movements movement
                  JOIN inventory ON inventory.product_id = movement.product_id
            )
            SELECT movement_id,
                   (effective_at AT TIME ZONE 'America/Lima')::date AS sold_day,
                   effective_at AS sold_at,
                   quantity,
                   COALESCE(stock_before, reconstructed_stock_after + quantity) AS stock_before,
                   COALESCE(stock_after, reconstructed_stock_after) AS stock_after,
                   CASE WHEN source_type = 'WEB_ORDER'
                              OR reason LIKE 'Pago web verificado #%'
                              OR reason LIKE 'Migración V6: descuento de pedido web pagado #%'
                        THEN 'Pedido web' ELSE 'Venta presencial' END AS channel,
                   CASE WHEN source_type = 'WEB_ORDER' THEN source_id
                        WHEN reason LIKE 'Pago web verificado #%'
                          OR reason LIKE 'Migración V6: descuento de pedido web pagado #%'
                        THEN SUBSTRING(reason FROM '#([0-9]+)$')::bigint
                        ELSE NULL END AS order_id,
                   CASE WHEN source_type = 'LOCAL_SALE' THEN source_id
                        WHEN reason LIKE 'Venta presencial #%'
                        THEN SUBSTRING(reason FROM '#([0-9]+)$')::bigint
                        ELSE NULL END AS sale_id
              FROM resolved_movements
             WHERE type = 'OUT'
               AND (
                   source_type IN ('WEB_ORDER', 'LOCAL_SALE')
                   OR reason = 'Venta presencial'
                   OR reason LIKE 'Venta presencial #%'
                   OR reason LIKE 'Pago web verificado #%'
                   OR reason LIKE 'Migración V6: descuento de pedido web pagado #%'
               )
               AND (effective_at AT TIME ZONE 'America/Lima')::date >= ?
               AND (effective_at AT TIME ZONE 'America/Lima')::date < ?
             ORDER BY effective_at DESC, movement_id DESC
            """, (rs, rowNum) -> {
                long rawOrderId = rs.getLong("order_id");
                Long orderId = rs.wasNull() ? null : rawOrderId;
                long rawSaleId = rs.getLong("sale_id");
                Long saleId = rs.wasNull() ? null : rawSaleId;
                return new ProductSaleMovement(
                        rs.getLong("movement_id"),
                        rs.getObject("sold_day", LocalDate.class),
                        rs.getObject("sold_at", OffsetDateTime.class),
                        rs.getInt("quantity"),
                        nullableInteger(rs, "stock_before"),
                        nullableInteger(rs, "stock_after"),
                        rs.getString("channel"),
                        orderId, saleId);
            }, productId, start, end);

        return new ProductSales(productId, selected.toString(), movements);
    }

    private Integer nullableInteger(ResultSet rs, String column) throws SQLException {
        Object value = rs.getObject(column);
        return value == null ? null : ((Number) value).intValue();
    }

    private YearMonth parseMonth(String value) {
        if (value == null || value.isBlank()) return YearMonth.now(STORE_ZONE);
        try {
            return YearMonth.parse(value);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El mes debe tener el formato AAAA-MM");
        }
    }

    private DailySales mapDaily(ResultSet rs) throws SQLException {
        return new DailySales(rs.getObject("day", LocalDate.class), rs.getInt("units_sold"),
                rs.getBigDecimal("revenue"), rs.getInt("transactions"));
    }
}
