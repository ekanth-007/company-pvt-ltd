ALTER TABLE cms_settings ADD COLUMN basic_plan_price VARCHAR(40) NOT NULL DEFAULT '₹2,999';
ALTER TABLE cms_settings ADD COLUMN standard_plan_price VARCHAR(40) NOT NULL DEFAULT '₹4,999';
ALTER TABLE cms_settings ADD COLUMN premium_plan_price VARCHAR(40) NOT NULL DEFAULT '₹12,999';
ALTER TABLE cms_settings ADD COLUMN enterprise_plan_price VARCHAR(40) NOT NULL DEFAULT '₹24,999+';
