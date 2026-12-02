-- 007_citrinemarbles_rebrand.sql — guarded rebrand of system-owned Website content.
--
-- This migration intentionally leaves product/category slugs, SKUs, customer
-- records, orders, inventory, analytics history, and user-submitted content
-- unchanged.

UPDATE site_settings
SET
  value = replace(
    replace(
      replace(value, 'STONEPLATTER', 'CITRINEMARBLES'),
      'Stoneplatter',
      'Citrinemarbles'
    ),
    'stoneplatter.com',
    'citrinemarbles.com'
  ),
  updated_at = CURRENT_TIMESTAMP
WHERE value LIKE '%Stoneplatter%'
   OR value LIKE '%STONEPLATTER%'
   OR value LIKE '%stoneplatter.com%';

INSERT INTO site_settings(key, value, updated_at)
VALUES
  ('brand_name', 'Citrinemarbles', CURRENT_TIMESTAMP),
  ('contact_email', 'contact@citrinemarbles.com', CURRENT_TIMESTAMP)
ON CONFLICT(key) DO UPDATE SET
  value = excluded.value,
  updated_at = excluded.updated_at;

UPDATE products
SET
  seo_title = replace(
    replace(seo_title, 'STONEPLATTER', 'CITRINEMARBLES'),
    'Stoneplatter',
    'Citrinemarbles'
  ),
  updated_at = CURRENT_TIMESTAMP
WHERE seo_title LIKE '%Stoneplatter%'
   OR seo_title LIKE '%STONEPLATTER%';

UPDATE products
SET
  seo_description = replace(
    replace(seo_description, 'STONEPLATTER', 'CITRINEMARBLES'),
    'Stoneplatter',
    'Citrinemarbles'
  ),
  updated_at = CURRENT_TIMESTAMP
WHERE seo_description LIKE '%Stoneplatter%'
   OR seo_description LIKE '%STONEPLATTER%';

UPDATE categories
SET
  seo_title = replace(
    replace(seo_title, 'STONEPLATTER', 'CITRINEMARBLES'),
    'Stoneplatter',
    'Citrinemarbles'
  )
WHERE seo_title LIKE '%Stoneplatter%'
   OR seo_title LIKE '%STONEPLATTER%';

UPDATE categories
SET
  seo_description = replace(
    replace(seo_description, 'STONEPLATTER', 'CITRINEMARBLES'),
    'Stoneplatter',
    'Citrinemarbles'
  )
WHERE seo_description LIKE '%Stoneplatter%'
   OR seo_description LIKE '%STONEPLATTER%';
