-- Reservations are separate from physical stock; existing orders remain historical.
ALTER TABLE inventory ADD COLUMN reserved_quantity INT NOT NULL DEFAULT 0 CHECK(reserved_quantity>=0);
ALTER TABLE orders ADD COLUMN expires_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN operation_code VARCHAR(40);
ALTER TABLE orders ADD COLUMN submitted_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN verified_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN rejection_reason VARCHAR(250);
CREATE INDEX idx_orders_expiry ON orders(status,expires_at);
-- Older PENDING orders were already deducted from inventory by the previous implementation.
-- Keep them as legacy orders; do not migrate them to the new reservation mechanism.
