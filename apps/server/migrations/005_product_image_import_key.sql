-- 005_product_image_import_key.sql — stable selector for controlled product-image imports.
CREATE UNIQUE INDEX IF NOT EXISTS idx_product_images_product_media
ON product_images(product_id, media_asset_id);
