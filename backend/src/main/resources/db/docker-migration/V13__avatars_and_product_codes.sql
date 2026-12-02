ALTER TABLE app_users ADD COLUMN avatar_data TEXT;
ALTER TABLE products ADD COLUMN barcode VARCHAR(80);
CREATE UNIQUE INDEX idx_products_barcode_unique ON products (LOWER(barcode)) WHERE barcode IS NOT NULL;
