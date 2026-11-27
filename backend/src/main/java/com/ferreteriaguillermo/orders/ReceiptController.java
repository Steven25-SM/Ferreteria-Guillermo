package com.ferreteriaguillermo.orders;

import com.ferreteriaguillermo.auth.User;
import com.ferreteriaguillermo.auth.UserRepository;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Objects;

@RestController
public class ReceiptController {
    private final OrderRepository orders;
    private final UserRepository users;
    private final JdbcTemplate jdbc;

    public ReceiptController(OrderRepository orders, UserRepository users, JdbcTemplate jdbc) {
        this.orders = orders;
        this.users = users;
        this.jdbc = jdbc;
    }

    public record ReceiptLine(Long productId, String productName, String sku, int quantity,
                            BigDecimal unitPrice, BigDecimal subtotal) {}
    public record ReceiptView(String receiptNumber, OffsetDateTime issuedAt, Long orderId,
                             String customerName, String customerEmail, String customerPhone,
                             String paymentMethod, List<ReceiptLine> products, BigDecimal total) {}
    private record ReceiptHeader(Long orderId, String status, String paymentStatus, String receiptNumber,
                               OffsetDateTime issuedAt, String customerName, String customerEmail,
                               String customerPhone, String paymentMethod, BigDecimal total) {}

    @GetMapping("/api/orders/{id}/receipt")
    public ReceiptView customerReceipt(@PathVariable Long id, Authentication authentication) {
        if (authentication == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        User user = users.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        StoreOrder order = orders.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!Objects.equals(order.userId, user.id))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return loadReceipt(id);
    }


    @GetMapping("/api/admin/orders/{id}/receipt")
    public ReceiptView adminReceipt(@PathVariable Long id) {
        return loadReceipt(id);
    }


    private ReceiptView loadReceipt(Long id) {
        try {
            List<ReceiptHeader> headers = jdbc.query("""
                SELECT o.id, o.status, o.payment_status, o.receipt_number, o.receipt_issued_at,
                       u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
                       o.payment_method, o.total
                  FROM orders o
                  LEFT JOIN app_users u ON u.id = o.user_id
                 WHERE o.id = ?
                """, (rs, rowNum) -> new ReceiptHeader(
                    rs.getLong("id"), rs.getString("status"), rs.getString("payment_status"),
                    rs.getString("receipt_number"), rs.getObject("receipt_issued_at", OffsetDateTime.class),
                    rs.getString("customer_name"), rs.getString("customer_email"), rs.getString("customer_phone"),
                    rs.getString("payment_method"), rs.getBigDecimal("total")), id);
            if (headers.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado");
            ReceiptHeader h = headers.get(0);
            if (!"CONFIRMED".equals(h.paymentStatus()) || !List.of("PAID", "COMPLETED", "DELIVERED").contains(h.status())
                    || h.receiptNumber() == null || h.issuedAt() == null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "El comprobante solo está disponible después de confirmar el pago");
            }
            List<ReceiptLine> lines = jdbc.query("""
                SELECT oi.product_id,
                       COALESCE(oi.product_name_snapshot, p.name, 'Producto') AS product_name,
                       COALESCE(oi.sku_snapshot, p.sku, '') AS sku,
                       oi.quantity, oi.unit_price,
                       (oi.quantity * oi.unit_price)::numeric(12,2) AS subtotal
                  FROM order_items oi
                  LEFT JOIN products p ON p.id = oi.product_id
                 WHERE oi.order_id = ?
                 ORDER BY oi.id
                """, (rs, rowNum) -> new ReceiptLine(
                    rs.getLong("product_id"), rs.getString("product_name"), rs.getString("sku"),
                    rs.getInt("quantity"), rs.getBigDecimal("unit_price"), rs.getBigDecimal("subtotal")), id);
            return new ReceiptView(h.receiptNumber(), h.issuedAt(), h.orderId(), h.customerName(), h.customerEmail(),
                    h.customerPhone(), h.paymentMethod(), lines, h.total());
        } catch (DataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "El comprobante no está disponible: la base de datos requiere la migración de recibos V8.");
        }
    }
}
