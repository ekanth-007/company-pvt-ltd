ALTER TABLE organization_settings ADD COLUMN payment_beneficiary_name VARCHAR(200);
ALTER TABLE organization_settings ADD COLUMN payment_bank_name VARCHAR(150);
ALTER TABLE organization_settings ADD COLUMN payment_account_number VARCHAR(80);
ALTER TABLE organization_settings ADD COLUMN payment_ifsc_code VARCHAR(40);
ALTER TABLE organization_settings ADD COLUMN payment_upi_id VARCHAR(120);
ALTER TABLE organization_settings ADD COLUMN payment_instructions VARCHAR(1000);
