-- V8: comprobante interno emitido al verificar el pago y stock antes/después de cada movimiento.
CREATE SEQUENCE IF NOT EXISTS boleta_number_seq START WITH 1 INCREMENT BY 1;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS receipt_number VARCHAR(40);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS receipt_issued_at TIMESTAMPTZ;

ALTER TABLE order_items ADD COLUMN IF NOT EXISTS product_name_snapshot VARCHAR(220);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS sku_snapshot VARCHAR(100);
UPDATE order_items oi
   SET product_name_snapshot = p.name,
       sku_snapshot = p.sku
  FROM products p
 WHERE p.id = oi.product_id
   AND (oi.product_name_snapshot IS NULL OR oi.sku_snapshot IS NULL);

ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS stock_before INT;
ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS stock_after INT;
ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS source_type VARCHAR(24);
ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS source_id BIGINT;

-- Vincula los movimientos web históricos con su pedido, sin alterar su fecha real de venta.
UPDATE stock_movements
   SET source_type = 'WEB_ORDER',
       source_id = SUBSTRING(reason FROM '#([0-9]+)$')::bigint
 WHERE source_type IS NULL
   AND (reason LIKE 'Pago web verificado #%'
        OR reason LIKE 'Migración V6: descuento de pedido web pagado #%');

-- Pedidos que ya tenían el pago confirmado reciben un comprobante retroactivo,
-- conservando la fecha de verificación original cuando está disponible.
WITH confirmed_orders AS (
    SELECT id,
           COALESCE(verified_at, created_at) AS issued_at,
           ROW_NUMBER() OVER (ORDER BY COALESCE(verified_at, created_at), id) AS sequence_number
      FROM orders
     WHERE payment_status = 'CONFIRMED'
       AND status IN ('PAID', 'COMPLETED', 'DELIVERED')
       AND receipt_number IS NULL
)
UPDATE orders o
   SET receipt_number = 'BG-' || TO_CHAR(c.issued_at AT TIME ZONE 'America/Lima', 'YYYY') || '-' || LPAD(c.sequence_number::TEXT, 6, '0'),
       receipt_issued_at = c.issued_at
  FROM confirmed_orders c
 WHERE o.id = c.id;

-- La siguiente emisión continúa después de los comprobantes retroactivos.
SELECT SETVAL(
    'boleta_number_seq',
    GREATEST(COALESCE((SELECT COUNT(*) FROM orders WHERE receipt_number IS NOT NULL), 0), 1),
    COALESCE((SELECT COUNT(*) FROM orders WHERE receipt_number IS NOT NULL), 0) > 0
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_receipt_number
    ON orders(receipt_number)
    WHERE receipt_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_date
    ON stock_movements(product_id, created_at DESC)
    WHERE type = 'OUT';
CREATE INDEX IF NOT EXISTS idx_stock_movements_source
    ON stock_movements(source_type, source_id)
    WHERE source_type IS NOT NULL;
