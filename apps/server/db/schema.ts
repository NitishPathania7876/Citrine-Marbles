import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
  role: text("role").default("user"),
  username: text("username").unique(),
  displayUsername: text("displayUsername")
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" })
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: integer("accessTokenExpiresAt", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refreshTokenExpiresAt", { mode: "timestamp" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull()
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }),
  updatedAt: integer("updatedAt", { mode: "timestamp" })
});

export const todos = sqliteTable(
  "todos",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId").notNull(),
    title: text("title").notNull(),
    done: integer("done", { mode: "boolean" }).notNull().default(false),
    createdAt: text("createdAt").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updatedAt").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [index("idx_todos_userId").on(table.userId)]
);

export const storageFiles = sqliteTable(
  "storage_files",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId"),
    gatewayFileId: text("gatewayFileId"),
    fileName: text("fileName").notNull(),
    fileSuffix: text("fileSuffix").notNull(),
    contentType: text("contentType").notNull().default("application/octet-stream"),
    fileSize: integer("fileSize").notNull(),
    objectKey: text("objectKey").notNull(),
    path: text("path").notNull(),
    downloadUrl: text("downloadUrl").notNull(),
    status: text("status", { enum: ["pending", "uploaded", "failed", "deleted"] }).notNull().default("pending"),
    errorMessage: text("errorMessage"),
    createdAt: text("createdAt").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updatedAt").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    index("idx_storage_files_userId").on(table.userId),
    index("idx_storage_files_objectKey").on(table.objectKey),
    index("idx_storage_files_status").on(table.status)
  ]
);

export const aiBusinessScenes = sqliteTable(
  "ai_business_scenes",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    sceneKey: text("scene_key").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    definition: text("definition").notNull().default("{}"),
    createdAt: text("createdAt").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updatedAt").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [index("idx_ai_business_scenes_scene_key").on(table.sceneKey)]
);

export const mediaAssets = sqliteTable("media_assets", {
  id: text("id").primaryKey(),
  url: text("url").notNull(),
  sha256: text("sha256").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull()
});

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    uniqueIndex("idx_categories_slug").on(table.slug),
    index("idx_categories_active_sort").on(table.active, table.sortOrder)
  ]
);

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    summary: text("summary").notNull().default(""),
    description: text("description").notNull().default(""),
    material: text("material").notNull().default(""),
    dimensions: text("dimensions").notNull().default(""),
    weightGrams: integer("weight_grams"),
    status: text("status", { enum: ["draft", "published", "archived"] }).notNull().default("draft"),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
    revision: integer("revision").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    uniqueIndex("idx_products_slug").on(table.slug),
    index("idx_products_status_category").on(table.status, table.categoryId),
    index("idx_products_featured").on(table.featured)
  ]
);

export const productVariants = sqliteTable(
  "product_variants",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sku: text("sku").notNull(),
    priceCents: integer("price_cents").notNull(),
    compareAtPriceCents: integer("compare_at_price_cents"),
    stockMode: text("stock_mode", { enum: ["tracked", "unique", "made_to_order"] }).notNull().default("tracked"),
    quantityOnHand: integer("quantity_on_hand").notNull().default(0),
    quantityReserved: integer("quantity_reserved").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(2),
    leadTimeDays: integer("lead_time_days"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    uniqueIndex("idx_product_variants_sku").on(table.sku),
    index("idx_product_variants_product").on(table.productId)
  ]
);

export const productImages = sqliteTable(
  "product_images",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    mediaAssetId: text("media_asset_id").references(() => mediaAssets.id, { onDelete: "set null" }),
    imageUrl: text("image_url"),
    altText: text("alt_text").notNull().default(""),
    focalX: integer("focal_x").notNull().default(50),
    focalY: integer("focal_y").notNull().default(50),
    sortOrder: integer("sort_order").notNull().default(0),
    isCover: integer("is_cover", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    uniqueIndex("idx_product_images_product_media").on(table.productId, table.mediaAssetId),
    index("idx_product_images_product_sort").on(table.productId, table.sortOrder),
    index("idx_product_images_media_asset").on(table.mediaAssetId)
  ]
);

export const carts = sqliteTable(
  "carts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["active", "converted", "abandoned"] }).notNull().default("active"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [index("idx_carts_user_status").on(table.userId, table.status)]
);

export const cartItems = sqliteTable(
  "cart_items",
  {
    id: text("id").primaryKey(),
    cartId: text("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
    variantId: text("variant_id").notNull().references(() => productVariants.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    uniqueIndex("idx_cart_items_cart_variant").on(table.cartId, table.variantId),
    index("idx_cart_items_cart").on(table.cartId)
  ]
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "restrict" }),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    shippingAddressJson: text("shipping_address_json").notNull(),
    status: text("status", {
      enum: ["pending_payment", "confirmed", "processing", "shipped", "completed", "cancelled"]
    }).notNull().default("pending_payment"),
    baseCurrency: text("base_currency").notNull().default("USD"),
    baseSubtotalCents: integer("base_subtotal_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    exchangeRate: text("exchange_rate").notNull().default("1"),
    rateAsOf: text("rate_as_of").notNull().default(""),
    subtotalCents: integer("subtotal_cents").notNull(),
    discountCents: integer("discount_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    discountCode: text("discount_code"),
    customerNote: text("customer_note").notNull().default(""),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    uniqueIndex("idx_orders_number").on(table.orderNumber),
    index("idx_orders_user_created").on(table.userId, table.createdAt),
    index("idx_orders_status").on(table.status)
  ]
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull(),
    variantId: text("variant_id").notNull(),
    productName: text("product_name").notNull(),
    variantName: text("variant_name").notNull(),
    sku: text("sku").notNull(),
    stockMode: text("stock_mode").notNull(),
    quantity: integer("quantity").notNull(),
    baseUnitPriceCents: integer("base_unit_price_cents").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    lineTotalCents: integer("line_total_cents").notNull()
  },
  (table) => [index("idx_order_items_order").on(table.orderId)]
);

export const discounts = sqliteTable(
  "discounts",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    code: text("code"),
    kind: text("kind", { enum: ["code", "automatic"] }).notNull().default("code"),
    valueType: text("value_type", { enum: ["percentage", "fixed"] }).notNull(),
    value: integer("value").notNull(),
    minimumSubtotalCents: integer("minimum_subtotal_cents").notNull().default(0),
    startsAt: text("starts_at"),
    endsAt: text("ends_at"),
    maximumUses: integer("maximum_uses"),
    perCustomerLimit: integer("per_customer_limit"),
    usedCount: integer("used_count").notNull().default(0),
    targetType: text("target_type", { enum: ["all", "category", "product"] }).notNull().default("all"),
    targetIdsJson: text("target_ids_json").notNull().default("[]"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    uniqueIndex("idx_discounts_code").on(table.code),
    index("idx_discounts_active_dates").on(table.active, table.startsAt, table.endsAt)
  ]
);

export const newsletterSubscribers = sqliteTable(
  "newsletter_subscribers",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull().default(""),
    consent: integer("consent", { mode: "boolean" }).notNull().default(true),
    status: text("status", { enum: ["subscribed", "unsubscribed"] }).notNull().default("subscribed"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [uniqueIndex("idx_newsletter_email").on(table.email)]
);

export const inquiries = sqliteTable(
  "inquiries",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull().default(""),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    status: text("status", { enum: ["new", "in_progress", "resolved"] }).notNull().default("new"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [index("idx_inquiries_status_created").on(table.status, table.createdAt)]
);

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
});

export const analyticsVisitors = sqliteTable(
  "analytics_visitors",
  {
    id: text("id").primaryKey(),
    firstSeenAt: text("first_seen_at").notNull(),
    lastSeenAt: text("last_seen_at").notNull(),
    firstCountry: text("first_country").notNull().default("Unknown"),
    firstRegion: text("first_region").notNull().default("Unknown"),
    lastCountry: text("last_country").notNull().default("Unknown"),
    lastRegion: text("last_region").notNull().default("Unknown"),
    firstDevice: text("first_device").notNull().default("other"),
    lastDevice: text("last_device").notNull().default("other"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    index("idx_analytics_visitors_first_seen").on(table.firstSeenAt),
    index("idx_analytics_visitors_last_seen").on(table.lastSeenAt)
  ]
);

export const analyticsSessions = sqliteTable(
  "analytics_sessions",
  {
    id: text("id").primaryKey(),
    visitorId: text("visitor_id").notNull().references(() => analyticsVisitors.id, { onDelete: "cascade" }),
    startedAt: text("started_at").notNull(),
    lastSeenAt: text("last_seen_at").notNull(),
    entryPath: text("entry_path").notNull(),
    exitPath: text("exit_path").notNull(),
    country: text("country").notNull().default("Unknown"),
    region: text("region").notNull().default("Unknown"),
    deviceType: text("device_type").notNull().default("other"),
    referrerHost: text("referrer_host").notNull().default(""),
    campaignSource: text("campaign_source").notNull().default(""),
    campaignMedium: text("campaign_medium").notNull().default(""),
    campaignName: text("campaign_name").notNull().default(""),
    pageViewCount: integer("page_view_count").notNull().default(0),
    consentVersion: text("consent_version").notNull().default("1")
  },
  (table) => [
    index("idx_analytics_sessions_visitor").on(table.visitorId),
    index("idx_analytics_sessions_started").on(table.startedAt),
    index("idx_analytics_sessions_last_seen").on(table.lastSeenAt),
    index("idx_analytics_sessions_country_region").on(table.country, table.region)
  ]
);

export const analyticsEvents = sqliteTable(
  "analytics_events",
  {
    id: text("id").primaryKey(),
    visitorId: text("visitor_id").notNull().references(() => analyticsVisitors.id, { onDelete: "cascade" }),
    sessionId: text("session_id").notNull().references(() => analyticsSessions.id, { onDelete: "cascade" }),
    eventName: text("event_name", {
      enum: ["page_view", "product_view", "add_to_cart", "checkout_started", "order_submitted"]
    }).notNull(),
    occurredAt: text("occurred_at").notNull(),
    path: text("path").notNull(),
    pageTitle: text("page_title").notNull().default(""),
    country: text("country").notNull().default("Unknown"),
    region: text("region").notNull().default("Unknown"),
    deviceType: text("device_type").notNull().default("other"),
    referrerHost: text("referrer_host").notNull().default(""),
    campaignSource: text("campaign_source").notNull().default(""),
    campaignMedium: text("campaign_medium").notNull().default(""),
    campaignName: text("campaign_name").notNull().default(""),
    productId: text("product_id").notNull().default(""),
    variantId: text("variant_id").notNull().default(""),
    sku: text("sku").notNull().default(""),
    orderId: text("order_id").notNull().default(""),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    index("idx_analytics_events_time").on(table.occurredAt),
    index("idx_analytics_events_name_time").on(table.eventName, table.occurredAt),
    index("idx_analytics_events_path_time").on(table.path, table.occurredAt),
    index("idx_analytics_events_session_time").on(table.sessionId, table.occurredAt),
    index("idx_analytics_events_country_region").on(table.country, table.region),
    index("idx_analytics_events_product_sku").on(table.productId, table.sku)
  ]
);

export const analyticsDailyTotals = sqliteTable(
  "analytics_daily_totals",
  {
    id: text("id").primaryKey(),
    day: text("day").notNull(),
    eventName: text("event_name").notNull(),
    path: text("path").notNull().default(""),
    country: text("country").notNull().default("Unknown"),
    region: text("region").notNull().default("Unknown"),
    deviceType: text("device_type").notNull().default("other"),
    referrerHost: text("referrer_host").notNull().default(""),
    campaignSource: text("campaign_source").notNull().default(""),
    campaignMedium: text("campaign_medium").notNull().default(""),
    campaignName: text("campaign_name").notNull().default(""),
    productId: text("product_id").notNull().default(""),
    variantId: text("variant_id").notNull().default(""),
    sku: text("sku").notNull().default(""),
    eventCount: integer("event_count").notNull().default(0),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
  },
  (table) => [
    index("idx_analytics_daily_day_event").on(table.day, table.eventName),
    index("idx_analytics_daily_product_sku").on(table.productId, table.sku)
  ]
);

export type Todo = typeof todos.$inferSelect;
export type NewTodo = typeof todos.$inferInsert;
export type StorageFile = typeof storageFiles.$inferSelect;
export type NewStorageFile = typeof storageFiles.$inferInsert;
export type AiBusinessScene = typeof aiBusinessScenes.$inferSelect;
export type NewAiBusinessScene = typeof aiBusinessScenes.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type ProductVariant = typeof productVariants.$inferSelect;
export type ProductImage = typeof productImages.$inferSelect;
export type Cart = typeof carts.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Discount = typeof discounts.$inferSelect;
export type AnalyticsVisitor = typeof analyticsVisitors.$inferSelect;
export type AnalyticsSession = typeof analyticsSessions.$inferSelect;
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
