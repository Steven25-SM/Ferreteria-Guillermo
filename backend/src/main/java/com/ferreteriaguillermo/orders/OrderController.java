package com.ferreteriaguillermo.orders;
import com.ferreteriaguillermo.auth.*;
import com.ferreteriaguillermo.inventory.*;
import com.ferreteriaguillermo.products.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Locale;
import java.util.*;
import org.springframework.security.core.Authentication;
@RestController public class OrderController {
    private final OrderRepository orders;
    private final OrderItemRepository items;
    private final SaleRepository sales;
    private final SaleItemRepository saleItems;
    private final ProductRepository products;
    private final InventoryRepository inventory;
    private final StockService stock;
    private final UserRepository users;
    private final JdbcTemplate jdbc;
    private final BillingService billing;
    public OrderController(OrderRepository o,OrderItemRepository i,SaleRepository s,SaleItemRepository si,ProductRepository p,InventoryRepository inv,StockService st,UserRepository u,JdbcTemplate db,BillingService billing) {
        this.billing=billing;
        orders=o;items=i;sales=s;saleItems=si;products=p;inventory=inv;stock=st;users=u;jdbc=db;
    }
    public record CartItem(Long productId,int quantity) {}
    public record CreateOrder(List<CartItem> items,String paymentMethod) {}
    public record SaleInput(List<CartItem> items,String paymentMethod) {}
    public record PaymentProof(String operationCode,String receiptKind,String receiptEmail,String buyerName,String buyerDocument,String buyerAddress) {}
    public record OrderView(Long id,String customerName,String customerEmail,String customerPhone,String status,String paymentMethod,String paymentStatus,BigDecimal total,String operationCode,String rejectionReason,OffsetDateTime expiresAt,OffsetDateTime submittedAt,List<CustomerLine> products) {}
    public record CustomerLine(Long productId,String productName,int quantity,BigDecimal unitPrice) {}
    public record CustomerOrder(Long id,String status,String paymentMethod,String paymentStatus,BigDecimal total,OffsetDateTime createdAt,OffsetDateTime expiresAt,List<CustomerLine> products) {}
    private User actor(Authentication auth) {
        if(auth==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return users.findByEmailIgnoreCase(auth.getName()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
    private void payment(String method) {
        if(method==null||!Set.of("CASH","YAPE","PLIN").contains(method))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Medio de pago no válido");
    }
    private StoreOrder getOwned(Long id,Authentication auth) {
        StoreOrder o=orders.lockOrder(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if(!Objects.equals(o.userId,actor(auth).id))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return o;
    }
    private List<CustomerLine> lines(Long orderId) {
        return items.findByOrderId(orderId).stream().map(i->new CustomerLine(i.productId,
            products.findById(i.productId).map(p->p.name).orElse("Producto"),i.quantity,i.unitPrice)).toList();
    }
    // Se valida disponibilidad, pero NUNCA se apartan unidades al crear el pedido.
    @PostMapping("/api/orders") @Transactional public Map<String,Object> order(@RequestBody CreateOrder input,Authentication auth) {
        if(input==null || input.paymentMethod()==null || !Set.of("YAPE","PLIN").contains(input.paymentMethod()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Selecciona Yape o Plin");
        if(input.items()==null||input.items().isEmpty()||input.items().size()>100)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Carrito inválido");
        long active=orders.findAll().stream().filter(o->Objects.equals(o.userId,actor(auth).id))
          .filter(o->Set.of("PENDING_PAYMENT","PAYMENT_REVIEW","PAID").contains(o.status)).count();
        if(active>=2)throw new ResponseStatusException(HttpStatus.CONFLICT,"Ya tienes dos pedidos activos; termina o cancela uno antes de continuar");
        TreeMap<Long,Integer> aggregated=new TreeMap<>();
        for(CartItem item:input.items()) {
            if(item==null||item.productId()==null||item.quantity()<1||item.quantity()>999)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Cantidad inválida");
            aggregated.merge(item.productId(),item.quantity(),Integer::sum);
            if(aggregated.get(item.productId())>999)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Cantidad excesiva");
        }
        BigDecimal total=BigDecimal.ZERO;
        List<OrderItem> lines=new ArrayList<>();
        for(var entry:aggregated.entrySet()) {
            Product product=products.findById(entry.getKey()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Producto no encontrado"));
            if(!product.active)throw new ResponseStatusException(HttpStatus.CONFLICT,"Producto inactivo");
            Inventory inv=inventory.findById(product.id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Sin inventario"));
            // Solo consulta informativa; NO cambia quantity ni reserva otra columna.
            if(inv.quantity-entry.getValue()<3)throw new ResponseStatusException(HttpStatus.CONFLICT,"Stock online insuficiente para "+product.name+" (se conservan 3 unidades en tienda)");
            OrderItem line=new OrderItem(); line.productId=product.id;line.quantity=entry.getValue();line.unitPrice=product.price;lines.add(line);
            total=total.add(product.price.multiply(BigDecimal.valueOf(entry.getValue())));
        }
        StoreOrder o=new StoreOrder();o.userId=actor(auth).id;o.total=total;o.paymentMethod=input.paymentMethod();
        o.status="PENDING_PAYMENT";o.paymentStatus="PENDING";o.expiresAt=OffsetDateTime.now().plusMinutes(15);
        orders.saveAndFlush(o);
        for(OrderItem line:lines) {line.orderId=o.id;items.save(line);}
        return Map.of("id",o.id,"total",o.total,"status",o.status,"expiresAt",o.expiresAt);
    }
    @PostMapping("/api/orders/{id}/proof") @Transactional public Map<String,String> proof(@PathVariable Long id,@RequestBody PaymentProof data,Authentication auth) {
        StoreOrder o=getOwned(id,auth);
        if(!"PENDING_PAYMENT".equals(o.status))throw new ResponseStatusException(HttpStatus.CONFLICT,"Pedido no está esperando pago");
        if(!o.expiresAt.isAfter(OffsetDateTime.now())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Plazo para enviar el aviso vencido. Si ya transferiste, contacta a la tienda.");
        String code=data==null?"":data.operationCode();
        if (code == null || ("YAPE".equals(o.paymentMethod) ? !code.matches("[0-9]{3}") : !code.matches("[A-Za-z0-9-]{4,40}"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "YAPE".equals(o.paymentMethod)
                ? "Ingresa el código de seguridad de Yape (exactamente 3 dígitos)"
                : "Ingresa la referencia de operación de Plin (4 a 40 caracteres)");
        }
        User buyer=actor(auth);
        billing.saveBuyer(id,data.receiptKind(),data.receiptEmail()==null?buyer.email:data.receiptEmail(),data.buyerName()==null?buyer.name:data.buyerName(),data.buyerDocument(),data.buyerAddress());
        o.operationCode=code;o.submittedAt=OffsetDateTime.now();o.status="PAYMENT_REVIEW";o.paymentStatus="UNVERIFIED";
        // A submitted code is NOT proof of payment; only the merchant can verify in the actual Yape/Plin app.
        orders.save(o);return Map.of("message","Aviso enviado para revisión. Todavía NO se ha confirmado el pago.");
    }
    @GetMapping("/api/orders/mine") public List<CustomerOrder> mine(Authentication auth) {
        Long userId=actor(auth).id;
        return orders.findAll().stream().filter(o->userId.equals(o.userId)).sorted(Comparator.comparing((StoreOrder o)->o.id).reversed())
            .map(o->new CustomerOrder(o.id,o.status,o.paymentMethod,o.paymentStatus,o.total,o.createdAt,o.expiresAt,lines(o.id))).toList();
    }
    @GetMapping("/api/admin/orders") public List<OrderView> list() {
        return orders.findAll().stream().sorted(Comparator.comparing((StoreOrder o)->o.id).reversed())
            .map(o->new OrderView(o.id,users.findById(o.userId).map(u->u.name).orElse("—"),users.findById(o.userId).map(u->u.email).orElse("—"),users.findById(o.userId).map(u->u.phone).orElse(null),o.status,o.paymentMethod,o.paymentStatus,o.total,o.operationCode,o.rejectionReason,o.expiresAt,o.submittedAt,lines(o.id))).toList();
    }
    private void closeWithoutStock(StoreOrder o,String newStatus) {
        // No hay stock retenido; solo se modifica el estado del pedido.
        o.status=newStatus;
        o.paymentStatus="EXPIRED".equals(newStatus)?"EXPIRED":"REJECTED";
        orders.save(o);
    }
    @PostMapping("/api/admin/orders/{id}/verify") @Transactional public Map<String,String> verify(@PathVariable Long id,Authentication auth) {
        StoreOrder o=orders.lockOrder(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if(!"PAYMENT_REVIEW".equals(o.status))throw new ResponseStatusException(HttpStatus.CONFLICT,"No existe un pago pendiente de verificar");
        // Bloquear filas en orden fijo y verificar TODO antes de descontar NADA.
        List<OrderItem> orderLines=items.findByOrderId(id).stream()
                .sorted(Comparator.comparing(i->i.productId)).toList();
        String unavailable=null;
        for(OrderItem line:orderLines) {
            Inventory inv=inventory.lockByProduct(line.productId).orElseThrow(()->new ResponseStatusException(HttpStatus.CONFLICT,"Inventario no encontrado"));
            if(inv.quantity-line.quantity<3 || products.findById(line.productId).map(p->!p.active).orElse(true)) {
                unavailable=products.findById(line.productId).map(p->p.name).orElse("Producto #"+line.productId);
                break;
            }
        }
        o.verifiedAt=OffsetDateTime.now();
        if(unavailable!=null) {
            // El dinero SÍ llegó, pero no se puede entregar. No se puede rechazar
            // ni dar por entregado hasta registrar una devolución real.
            o.status="REFUND_PENDING";
            o.paymentStatus="REFUND_REQUIRED";
            o.rejectionReason="Sin disponibilidad: "+unavailable;
            orders.save(o);
            return Map.of("message","Pago recibido, pero el stock se agotó. NO se descontó inventario. Debes devolver el dinero y marcar la devolución.");
        }
        Long actorId=actor(auth).id;
        // ÚNICO punto de descuento del pedido web. Las ventas locales siguen
        // descontando al confirmar la venta de mostrador.
        for(OrderItem line:orderLines)
            stock.move(line.productId,"OUT",line.quantity,actorId,"Pago web verificado #"+id,"WEB_ORDER",id);
        o.status="PAID";
        o.paymentStatus="CONFIRMED";
        orders.save(o);
        String receiptMessage = issueReceiptIfSchemaAvailable(id);
        return Map.of("message","Pago comprobado. Stock descontado una sola vez; pedido listo para recojo." + receiptMessage);
    }
    private String issueReceiptIfSchemaAvailable(Long orderId) {
        Boolean sequenceExists = jdbc.queryForObject("SELECT to_regclass('public.boleta_number_seq') IS NOT NULL", Boolean.class);
        Boolean receiptColumnsExist = jdbc.queryForObject("""
            SELECT COUNT(*) = 2 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'orders'
               AND column_name IN ('receipt_number', 'receipt_issued_at')
            """, Boolean.class);
        if (!Boolean.TRUE.equals(sequenceExists) || !Boolean.TRUE.equals(receiptColumnsExist)) {
            return " Aviso: falta aplicar la migración V8 de comprobantes; no se emitió boleta.";
        }
        Long sequence = jdbc.queryForObject("SELECT nextval('boleta_number_seq')", Long.class);
        OffsetDateTime issuedAt = OffsetDateTime.now(ZoneId.of("America/Lima"));
        String receiptNumber = "BG-" + issuedAt.getYear() + "-" + String.format(Locale.ROOT, "%06d", sequence);
        jdbc.update("UPDATE orders SET receipt_number = ?, receipt_issued_at = ? WHERE id = ?",
                receiptNumber, issuedAt, orderId);
        return " Boleta interna " + receiptNumber + " emitida.";
    }


    @PostMapping("/api/admin/orders/{id}/complete") @Transactional public Map<String,String> complete(@PathVariable Long id) {
        StoreOrder o=orders.lockOrder(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if(!"PAID".equals(o.status))throw new ResponseStatusException(HttpStatus.CONFLICT,"Verifica el pago antes de entregar");
        // El descuento YA ocurrió en verify; aquí solo se registra la entrega.
        o.status="COMPLETED";
        orders.save(o);
        billing.onDelivered(id);
        return Map.of("message","Pedido entregado. El comprobante se enviará al correo indicado cuando se adjunte el PDF de SUNAT y esté configurado el correo del negocio.");
    }
    @PostMapping("/api/admin/orders/{id}/reject") @Transactional public Map<String,String> reject(@PathVariable Long id) {
        StoreOrder o=orders.lockOrder(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if(!Set.of("PAYMENT_REVIEW","PENDING_PAYMENT").contains(o.status))throw new ResponseStatusException(HttpStatus.CONFLICT,"Pedido ya procesado");
        // Solo si NO se recibió dinero; cuando sí llegó y no hay stock, usar REFUND_PENDING.
        closeWithoutStock(o,"REJECTED");
        return Map.of("message","Aviso rechazado; el inventario no se modificó");
    }
    @PostMapping("/api/orders/{id}/cancel") @Transactional public Map<String,String> cancelOwn(@PathVariable Long id,Authentication auth) {
        StoreOrder o=getOwned(id,auth);
        if(!"PENDING_PAYMENT".equals(o.status))throw new ResponseStatusException(HttpStatus.CONFLICT,"No se puede cancelar un aviso enviado; contacta a la tienda");
        closeWithoutStock(o,"CANCELLED");
        return Map.of("message","Intento de pago cancelado (sin alterar stock)");
    }
    @PostMapping("/api/admin/orders/{id}/refund-complete") @Transactional public Map<String,String> refundComplete(@PathVariable Long id) {
        StoreOrder o=orders.lockOrder(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if(!"REFUND_PENDING".equals(o.status))throw new ResponseStatusException(HttpStatus.CONFLICT,"El pedido no está pendiente de devolución");
        // Confirmación manual: el sistema no envía dinero por Yape ni Plin.
        o.status="REFUNDED";
        o.paymentStatus="REFUNDED";
        orders.save(o);
        return Map.of("message","Devolución registrada; inventario sin cambios");
    }
    @PostMapping("/api/admin/orders/{id}/cancel") public void legacyCancel() {
        throw new ResponseStatusException(HttpStatus.GONE,"Usa la verificación o rechazo de pagos");
    }
    @PostMapping("/api/admin/sales") @Transactional public Map<String,Object> sale(@RequestBody SaleInput input,Authentication auth) {
        if(input==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Venta inválida");
        payment(input.paymentMethod());
        if(input.items()==null||input.items().isEmpty()||input.items().size()>100)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Agrega al menos un producto");
        Map<Long,Integer> aggregated=new TreeMap<>();
        for(CartItem item:input.items()) {
            if(item==null||item.productId()==null||item.quantity()<=0||item.quantity()>999)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Producto o cantidad inválidos");
            aggregated.merge(item.productId(),item.quantity(),Integer::sum);
            if(aggregated.get(item.productId())>999)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Cantidad excesiva");
        }
        // Precio y artículos fijados en el servidor; nunca confiar en totales del navegador.
        BigDecimal total=BigDecimal.ZERO;
        List<SaleItem> lines=new ArrayList<>();
        for(var entry:aggregated.entrySet()) {
            Product product=products.findById(entry.getKey()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Producto no encontrado"));
            if(!product.active)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Producto inactivo");
            SaleItem line=new SaleItem();
            line.productId=product.id;
            line.quantity=entry.getValue();
            line.unitPrice=product.price;
            lines.add(line);
            total=total.add(product.price.multiply(BigDecimal.valueOf(entry.getValue())));
        }
        User user=actor(auth);
        // Se crea primero la cabecera para asociar cada salida de stock a su venta.
        // Todo permanece dentro de la misma transacción: si falta stock, se revierte también la venta.
        Sale sale=new Sale();
        sale.actorId=user.id;
        sale.total=total;
        sale.paymentMethod=input.paymentMethod();
        sales.saveAndFlush(sale);
        for(SaleItem line:lines) {
            stock.move(line.productId,"OUT",line.quantity,user.id,"Venta presencial #"+sale.id,"LOCAL_SALE",sale.id);
            line.saleId=sale.id;
            saleItems.save(line);
        }
        return Map.of("id",sale.id,"total",sale.total,"items",lines.size());
    }
}
