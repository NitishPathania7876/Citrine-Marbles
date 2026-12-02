-- 004_stoneplatter_commerce.sql — Stoneplatter catalog, inventory, orders, discounts and content.
CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY NOT NULL,
  url TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_categories_active_sort ON categories(active, sort_order);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  material TEXT NOT NULL DEFAULT '',
  dimensions TEXT NOT NULL DEFAULT '',
  weight_grams INTEGER,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_products_status_category ON products(status, category_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured);

CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  price_cents INTEGER NOT NULL,
  compare_at_price_cents INTEGER,
  stock_mode TEXT NOT NULL DEFAULT 'tracked' CHECK(stock_mode IN ('tracked','unique','made_to_order')),
  quantity_on_hand INTEGER NOT NULL DEFAULT 0,
  quantity_reserved INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 2,
  lead_time_days INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants(product_id);

CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  media_asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  image_url TEXT,
  alt_text TEXT NOT NULL DEFAULT '',
  focal_x INTEGER NOT NULL DEFAULT 50,
  focal_y INTEGER NOT NULL DEFAULT 50,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_cover INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(media_asset_id IS NOT NULL OR image_url IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_product_images_product_sort ON product_images(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_product_images_media_asset ON product_images(media_asset_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_product_images_one_cover ON product_images(product_id) WHERE is_cover = 1;

CREATE TABLE IF NOT EXISTS carts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','converted','abandoned')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_carts_user_status ON carts(user_id, status);

CREATE TABLE IF NOT EXISTS cart_items (
  id TEXT PRIMARY KEY,
  cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  variant_id TEXT NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK(quantity > 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(cart_id, variant_id)
);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE RESTRICT,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  shipping_address_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment' CHECK(status IN ('pending_payment','confirmed','processing','shipped','completed','cancelled')),
  base_currency TEXT NOT NULL DEFAULT 'USD',
  base_subtotal_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  exchange_rate TEXT NOT NULL DEFAULT '1',
  rate_as_of TEXT NOT NULL DEFAULT '',
  subtotal_cents INTEGER NOT NULL,
  discount_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL,
  discount_code TEXT,
  customer_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  variant_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  stock_mode TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  base_unit_price_cents INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  line_total_cents INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS discounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  kind TEXT NOT NULL DEFAULT 'code' CHECK(kind IN ('code','automatic')),
  value_type TEXT NOT NULL CHECK(value_type IN ('percentage','fixed')),
  value INTEGER NOT NULL,
  minimum_subtotal_cents INTEGER NOT NULL DEFAULT 0,
  starts_at TEXT,
  ends_at TEXT,
  maximum_uses INTEGER,
  per_customer_limit INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  target_type TEXT NOT NULL DEFAULT 'all' CHECK(target_type IN ('all','category','product')),
  target_ids_json TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_discounts_active_dates ON discounts(active, starts_at, ends_at);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  consent INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'subscribed' CHECK(status IN ('subscribed','unsubscribed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','in_progress','resolved')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_inquiries_status_created ON inquiries(status, created_at);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO categories(id,name,slug,description,seo_title,seo_description,sort_order) VALUES
('cat-bowls','Bowls','bowls','Sculptural marble bowls for serving and display.','Marble Bowls | Stoneplatter','Explore hand-finished marble bowls for refined tables and interiors.',10),
('cat-candle','Candle Holders','candle-holders','Carved stone candle and incense accents.','Marble Candle Holders | Stoneplatter','Discover decorative marble candle holders and carved ambient accents.',20),
('cat-serveware','Serveware','serveware','Statement platters and entertaining pieces.','Marble Serveware | Stoneplatter','Shop marble serveware designed for considered entertaining.',30),
('cat-glass','Marble Vessels','marble-vessels','Carved tumblers, cups and decorative vessels.','Marble Vessels | Stoneplatter','Explore carved marble tumblers, cups and decorative vessels.',40),
('cat-decor','Decorative Trays','decorative-trays','Lotus, paisley and conch-inspired decorative forms.','Decorative Marble Trays | Stoneplatter','Discover sculptural marble trays inspired by botanical and heritage forms.',50),
('cat-plates','Plates & Catchalls','plates-catchalls','Versatile marble plates and catchall trays.','Marble Plates & Catchalls | Stoneplatter','Shop marble plates and catchall trays for table and dressing spaces.',60),
('cat-bath','Bath Accessories','bath-accessories','Quiet marble details for bath spaces.','Marble Bath Accessories | Stoneplatter','Explore refined marble accessories for calm, considered bathrooms.',70);

INSERT OR IGNORE INTO products(id,category_id,name,slug,summary,description,material,dimensions,weight_grams,status,seo_title,seo_description,featured,is_sample) VALUES
('prod-lotus-bowl','cat-bowls','Lotus Bowl','lotus-bowl','A softly carved bowl inspired by unfolding lotus petals.','Sample description — replace with the exact story, finish and intended use for this product.','Natural marble — sample detail','20 × 20 × 7 cm — sample',1800,'published','Lotus Marble Bowl | Stoneplatter','A sculptural lotus-inspired marble bowl for luxury home décor.',1,1),
('prod-paisley-bowl','cat-bowls','Paisley Bowl','paisley-bowl','A decorative bowl with a flowing heritage-inspired silhouette.','Sample description — add the exact carving process, finish and care guidance.','Natural marble — sample detail','22 × 16 × 6 cm — sample',1600,'published','Paisley Marble Bowl | Stoneplatter','Explore a hand-finished paisley marble bowl for refined interiors.',1,1),
('prod-pipe-bowl','cat-bowls','Ribbed Bowl','pipe-bowl','A rhythmic carved edge gives this bowl a sculptural presence.','Sample description — replace with verified product details.','Natural marble — sample detail','18 × 18 × 8 cm — sample',1500,'published','Ribbed Marble Bowl | Stoneplatter','A sculptural ribbed marble bowl designed for display and serving.',0,1),
('prod-frill-platter','cat-serveware','Grand Frill Platter','frill-platter','A generous statement platter with a hand-carved rippled rim.','Sample description — update dimensions, weight, finish and food-use guidance.','Natural marble — sample detail','38 × 38 × 6 cm — sample',4200,'published','Grand Frill Marble Platter | Stoneplatter','A large hand-carved marble platter for statement entertaining.',1,1),
('prod-frill-bowl','cat-serveware','Frill Serving Bowl','frill-bowl','A graceful serving form balancing softness and stone.','Sample description — replace with verified product details.','Natural marble — sample detail','28 × 28 × 9 cm — sample',2800,'published','Frill Marble Serving Bowl | Stoneplatter','A refined marble serving bowl with a sculpted frill edge.',0,1),
('prod-marble-tumbler','cat-glass','Carved Marble Tumbler','marble-tumbler','A pierced marble vessel with a fitted lid and tactile finish.','Sample description — specify intended use and care before public launch.','Natural marble — sample detail','9 × 9 × 14 cm — sample',900,'published','Carved Marble Tumbler | Stoneplatter','A decorative carved marble tumbler with matching lid.',0,1),
('prod-floral-candle','cat-candle','Floral Candle Pillars','floral-candle-pillar','A pair of tall carved pillars bringing warm rhythm to a room.','Sample description — confirm candle or incense compatibility before public launch.','Carved stone — sample detail','8 × 8 × 36 cm — sample',3200,'published','Floral Stone Candle Pillars | Stoneplatter','Tall carved decorative pillars with floral and leaf motifs.',1,1),
('prod-conch-diya','cat-decor','Conch Diya Tray','conch-diya','A ceremonial conch-inspired form for flowers and candlelight.','Sample description — confirm exact ritual, decorative and care guidance.','Natural marble — sample detail','30 × 15 × 8 cm — sample',2100,'published','Conch Marble Diya Tray | Stoneplatter','A hand-carved conch-inspired marble tray for meaningful interiors.',1,1),
('prod-lotus-catchall','cat-plates','Lotus Catchall','lotus-catchall','A botanical catchall for jewellery and daily essentials.','Sample description — replace with verified product details.','Natural marble — sample detail','25 × 25 × 4 cm — sample',1900,'published','Lotus Marble Catchall | Stoneplatter','A lotus-shaped marble catchall for jewellery and everyday objects.',1,1),
('prod-classic-plate','cat-plates','Classic Marble Plate','classic-marble-plate','A quiet circular plate with a clean hand-finished edge.','Sample description — confirm food-use suitability and finish.','Natural marble — sample detail','24 cm diameter — sample',1700,'published','Classic Marble Plate | Stoneplatter','A minimal hand-finished marble plate for table and display.',0,1),
('prod-sculpted-plate','cat-plates','Sculpted Serving Plate','sculpted-serving-plate','A botanical geometric edge turns this plate into an object.','Sample description — replace with verified product details.','Natural marble — sample detail','30 × 30 × 4 cm — sample',2400,'published','Sculpted Marble Serving Plate | Stoneplatter','A botanical sculpted marble serving plate for luxury interiors.',0,1),
('prod-soap-dish','cat-bath','Pomegranate Soap Dish','pomegranate-soap-dish','A playful pomegranate silhouette carved for the bath.','Sample description — confirm drainage, dimensions and finish.','Natural marble — sample detail','15 × 13 × 3 cm — sample',750,'published','Pomegranate Marble Soap Dish | Stoneplatter','A carved pomegranate-shaped marble soap dish for refined bathrooms.',1,1);

INSERT OR IGNORE INTO product_variants(id,product_id,name,sku,price_cents,compare_at_price_cents,stock_mode,quantity_on_hand,quantity_reserved,low_stock_threshold,lead_time_days) VALUES
('var-lotus-bowl','prod-lotus-bowl','Standard','SP-BWL-LOT-01',12900,14900,'tracked',8,0,2,NULL),
('var-paisley-bowl','prod-paisley-bowl','Standard','SP-BWL-PAI-01',11900,NULL,'tracked',6,0,2,NULL),
('var-pipe-bowl','prod-pipe-bowl','Standard','SP-BWL-RIB-01',10900,NULL,'made_to_order',0,0,0,14),
('var-frill-platter','prod-frill-platter','Large','SP-SRV-FRL-01',24900,27900,'made_to_order',0,0,0,21),
('var-frill-bowl','prod-frill-bowl','Medium','SP-SRV-FRB-01',18900,NULL,'tracked',4,0,1,NULL),
('var-marble-tumbler','prod-marble-tumbler','Standard','SP-VSL-TMB-01',7900,NULL,'unique',1,0,1,NULL),
('var-floral-candle','prod-floral-candle','Pair','SP-CND-FLP-01',16900,NULL,'unique',1,0,1,NULL),
('var-conch-diya','prod-conch-diya','Standard','SP-DEC-CNC-01',14900,NULL,'made_to_order',0,0,0,18),
('var-lotus-catchall','prod-lotus-catchall','Standard','SP-PLT-LTC-01',13900,15900,'tracked',5,0,1,NULL),
('var-classic-plate','prod-classic-plate','Standard','SP-PLT-CLS-01',9900,NULL,'tracked',10,0,2,NULL),
('var-sculpted-plate','prod-sculpted-plate','Standard','SP-PLT-SCP-01',15900,NULL,'made_to_order',0,0,0,14),
('var-soap-dish','prod-soap-dish','Standard','SP-BTH-POM-01',5900,NULL,'tracked',12,0,3,NULL);

INSERT OR IGNORE INTO discounts(id,name,code,kind,value_type,value,minimum_subtotal_cents,maximum_uses,per_customer_limit,target_type,target_ids_json,active) VALUES
('disc-welcome','Welcome sample offer','WELCOME10','code','percentage',10,5000,100,1,'all','[]',1);

INSERT OR IGNORE INTO site_settings(key,value) VALUES
('brand_name','Stoneplatter'),
('tagline','Sculpted by hand. Designed for considered homes.'),
('currency','USD'),
('supported_currencies','USD,EUR,GBP,INR,AUD,CAD,SGD,AED,JPY'),
('contact_email',''),
('contact_phone',''),
('address',''),
('shipping_note','Delivery pricing is confirmed after your order request.'),
('seo_title','Stoneplatter | Luxury Marble Home Décor'),
('seo_description','Discover sculptural marble bowls, serveware, candle holders, trays and home accents, hand-finished for considered interiors.'),
('privacy_content','Starter template — describe what customer and newsletter information Stoneplatter collects, why it is used, how long it is kept, and how customers can request access or deletion. Review for your jurisdiction before public launch.'),
('terms_content','Starter template — define product information, sample details, orders awaiting payment, pricing, cancellations, intellectual property, liability and governing law. Review for your jurisdiction before public launch.'),
('shipping_returns_content','Starter template — define service areas, fragile-goods packaging, delivery quotations, dispatch estimates, damage reporting, returns and custom or made-to-order exclusions. Replace with Stoneplatter policies before public launch.');
