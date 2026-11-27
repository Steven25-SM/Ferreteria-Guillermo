-- V6: ningún intento de pago aparta inventario. Solo se descuenta al verificar el ingreso.
-- Las órdenes PAID anteriores a V6 sí tenían stock reservado, aún no consumido.
-- Se contabilizan UNA VEZ durante esta migración para que la entrega futura no vuelva a descontar.
DO $$
BEGIN
 IF EXISTS (
    SELECT 1 FROM inventory i JOIN (
      SELECT oi.product_id, SUM(oi.quantity)::integer AS paid_qty
      FROM order_items oi JOIN orders o ON o.id=oi.order_id
      WHERE o.status='PAID' GROUP BY oi.product_id
    ) paid ON paid.product_id=i.product_id
    WHERE paid.paid_qty > i.quantity
 ) THEN
    RAISE EXCEPTION 'V6: hay pedidos PAID anteriores que exceden el inventario físico. Corrige estos datos antes de migrar.';
 END IF;
END $$;

INSERT INTO stock_movements(product_id,actor_id,type,quantity,reason)
SELECT oi.product_id,NULL,'OUT',oi.quantity,
       'Migración V6: descuento de pedido web pagado #' || o.id
FROM order_items oi JOIN orders o ON o.id=oi.order_id
WHERE o.status='PAID';

UPDATE inventory i SET quantity=i.quantity-p.paid_qty
FROM (
 SELECT oi.product_id, SUM(oi.quantity)::integer AS paid_qty
 FROM order_items oi JOIN orders o ON o.id=oi.order_id
 WHERE o.status='PAID' GROUP BY oi.product_id
) p WHERE i.product_id=p.product_id;

-- Los pedidos sin verificar quedan pendientes, sin unidades apartadas.
-- El esquema impide volver a realizar bloqueos de inventario por accidente.
ALTER TABLE inventory DROP COLUMN reserved_quantity;
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product ON sale_items(product_id);
