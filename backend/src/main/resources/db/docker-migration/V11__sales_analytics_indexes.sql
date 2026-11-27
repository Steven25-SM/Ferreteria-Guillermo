-- Índices para el resumen mensual y el historial diario de ventas por producto.
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status_created_at ON orders(status, created_at);
CREATE INDEX IF NOT EXISTS idx_sale_items_product_sale ON sale_items(product_id, sale_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_order ON order_items(product_id, order_id);
