ALTER TABLE app_users ADD COLUMN phone VARCHAR(9);
ALTER TABLE app_users ADD CONSTRAINT chk_customer_phone CHECK (phone IS NULL OR phone ~ '^9[0-9]{8}$');
