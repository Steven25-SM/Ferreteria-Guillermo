CREATE TABLE order_billing (
 order_id BIGINT PRIMARY KEY REFERENCES orders(id),
 kind VARCHAR(12) NOT NULL DEFAULT 'BOLETA',
 email VARCHAR(255) NOT NULL,
 buyer_name VARCHAR(160) NOT NULL,
 buyer_document VARCHAR(16),
 buyer_address VARCHAR(300),
 document_number VARCHAR(40),
 pdf_key VARCHAR(80),
 uploaded_at TIMESTAMPTZ,
 email_status VARCHAR(32) NOT NULL DEFAULT 'WAITING_DELIVERY',
 email_attempts INT NOT NULL DEFAULT 0,
 email_error VARCHAR(300),
 email_sent_at TIMESTAMPTZ,
 email_next_attempt TIMESTAMPTZ
);
