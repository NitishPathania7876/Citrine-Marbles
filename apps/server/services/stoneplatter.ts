import { and, desc, eq, sql } from "drizzle-orm";
import { calculateShippingEstimate, getShippingConfig } from "@repo/shared/shipping";
import { DatabaseError, executeSql, getDb } from "../_core/db";
import {
  cartItems,
  carts,
  categories,
  discounts,
  inquiries,
  newsletterSubscribers,
  orderItems,
  orders,
  productImages,
  products,
  productVariants,
  siteSettings,
  user
} from "../db/schema";

type DbRow = Record<string, unknown>;

export type StockMode = "tracked" | "unique" | "made_to_order";
export type ProductStatus = "draft" | "published" | "archived";
export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled";

export type ProductInput = {
  id?: string;
  categoryId: string | null;
  name: string;
  slug?: string;
  summary: string;
  description: string;
  material: string;
  dimensions: string;
  weightGrams: number | null;
  status: ProductStatus;
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
  isSample?: boolean;
  variants: Array<{
    id?: string;
    name: string;
    sku: string;
    priceCents: number;
    compareAtPriceCents: number | null;
    stockMode: StockMode;
    quantityOnHand: number;
    lowStockThreshold: number;
    leadTimeDays: number | null;
    active: boolean;
  }>;
};

export type DiscountInput = {
  id?: string;
  name: string;
  code: string | null;
  kind: "code" | "automatic";
  valueType: "percentage" | "fixed";
  value: number;
  minimumSubtotalCents: number;
  startsAt: string | null;
  endsAt: string | null;
  maximumUses: number | null;
  perCustomerLimit: number | null;
  targetType: "all" | "category" | "product";
  targetIds: string[];
  active: boolean;
};

export type CategoryInput = {
  id?: string;
  name: string;
  slug?: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  active: boolean;
};

const CURRENCY_CODES = new Set(["USD", "EUR", "GBP", "INR", "AUD", "CAD", "SGD", "AED", "JPY"]);
const rateCache = new Map<string, { rate: number; date: string; expiresAt: number }>();

function nowIso() {
  return new Date().toISOString();
}

function uid(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function rowString(row: DbRow, key: string) {
  const value = row[key];
  return value === null || value === undefined ? "" : String(value);
}

function rowNumber(row: DbRow, key: string) {
  const value = Number(row[key] ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function rowBoolean(row: DbRow, key: string) {
  return rowNumber(row, key) === 1;
}

function parseJsonArray(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function parseJsonObject(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

function mapProductRow(row: DbRow) {
  return {
    id: rowString(row, "id"),
    categoryId: rowString(row, "categoryId") || null,
    categoryName: rowString(row, "categoryName"),
    categorySlug: rowString(row, "categorySlug"),
    name: rowString(row, "name"),
    slug: rowString(row, "slug"),
    summary: rowString(row, "summary"),
    description: rowString(row, "description"),
    material: rowString(row, "material"),
    dimensions: rowString(row, "dimensions"),
    weightGrams: row["weightGrams"] === null ? null : rowNumber(row, "weightGrams"),
    status: rowString(row, "status") as ProductStatus,
    seoTitle: rowString(row, "seoTitle"),
    seoDescription: rowString(row, "seoDescription"),
    featured: rowBoolean(row, "featured"),
    isSample: rowBoolean(row, "isSample"),
    revision: rowNumber(row, "revision"),
    coverImage: rowString(row, "coverImage"),
    coverAlt: rowString(row, "coverAlt"),
    focalX: rowNumber(row, "focalX") || 50,
    focalY: rowNumber(row, "focalY") || 50,
    priceCents: rowNumber(row, "priceCents"),
    compareAtPriceCents: row["compareAtPriceCents"] === null ? null : rowNumber(row, "compareAtPriceCents"),
    stockMode: rowString(row, "stockMode") as StockMode,
    quantityOnHand: rowNumber(row, "quantityOnHand"),
    quantityReserved: rowNumber(row, "quantityReserved"),
    leadTimeDays: row["leadTimeDays"] === null ? null : rowNumber(row, "leadTimeDays"),
    availableQuantity: Math.max(0, rowNumber(row, "quantityOnHand") - rowNumber(row, "quantityReserved"))
  };
}

export async function listCategories(includeInactive = false) {
  const result = await executeSql(
    `SELECT id, name, slug, description, seo_title AS seoTitle,
      seo_description AS seoDescription, sort_order AS sortOrder, active
     FROM categories
     ${includeInactive ? "" : "WHERE active = 1"}
     ORDER BY sort_order ASC, name ASC`
  );
  return result.rows.map((row) => ({
    id: rowString(row as DbRow, "id"),
    name: rowString(row as DbRow, "name"),
    slug: rowString(row as DbRow, "slug"),
    description: rowString(row as DbRow, "description"),
    seoTitle: rowString(row as DbRow, "seoTitle"),
    seoDescription: rowString(row as DbRow, "seoDescription"),
    sortOrder: rowNumber(row as DbRow, "sortOrder"),
    active: rowBoolean(row as DbRow, "active")
  }));
}

export async function saveCategory(input: CategoryInput) {
  const id = input.id ?? uid("category");
  const slug = normalizeSlug(input.slug || input.name);
  if (!slug) throw new DatabaseError("DATABASE_QUERY_FAILED", "Category slug is required", 400);
  const values = {
    name: input.name.trim(),
    slug,
    description: input.description.trim(),
    seoTitle: input.seoTitle.trim(),
    seoDescription: input.seoDescription.trim(),
    sortOrder: input.sortOrder,
    active: input.active,
    updatedAt: nowIso()
  };
  const existing = input.id ? await getDb().query.categories.findFirst({ where: eq(categories.id, input.id) }) : null;
  if (existing) {
    await getDb().update(categories).set(values).where(eq(categories.id, id));
  } else {
    await getDb().insert(categories).values({ id, ...values, createdAt: nowIso() });
  }
  return listCategories(true);
}

export async function listProducts(input: {
  categorySlug?: string;
  featured?: boolean;
  search?: string;
  includeAdmin?: boolean;
}) {
  const clauses: string[] = [];
  const args: Array<string | number> = [];
  if (!input.includeAdmin) clauses.push("p.status = 'published'");
  if (input.categorySlug) {
    clauses.push("c.slug = ?");
    args.push(input.categorySlug);
  }
  if (input.featured) clauses.push("p.featured = 1");
  if (input.search) {
    clauses.push("(lower(p.name) LIKE ? OR lower(p.summary) LIKE ? OR lower(p.material) LIKE ?)");
    const term = `%${input.search.toLowerCase()}%`;
    args.push(term, term, term);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const result = await executeSql(
    `SELECT p.id, p.category_id AS categoryId, c.name AS categoryName, c.slug AS categorySlug,
      p.name, p.slug, p.summary, p.description, p.material, p.dimensions,
      p.weight_grams AS weightGrams, p.status, p.seo_title AS seoTitle,
      p.seo_description AS seoDescription, p.featured, p.is_sample AS isSample, p.revision,
      COALESCE(ma.url, pi.image_url, '') AS coverImage, COALESCE(pi.alt_text, '') AS coverAlt,
      COALESCE(pi.focal_x, 50) AS focalX, COALESCE(pi.focal_y, 50) AS focalY,
      COALESCE(v.price_cents, 0) AS priceCents, v.compare_at_price_cents AS compareAtPriceCents,
      COALESCE(v.stock_mode, 'tracked') AS stockMode, COALESCE(v.quantity_on_hand, 0) AS quantityOnHand,
      COALESCE(v.quantity_reserved, 0) AS quantityReserved, v.lead_time_days AS leadTimeDays
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_cover = 1
     LEFT JOIN media_assets ma ON ma.id = pi.media_asset_id
     LEFT JOIN product_variants v ON v.id = (
       SELECT v2.id FROM product_variants v2
       WHERE v2.product_id = p.id AND v2.active = 1
       ORDER BY v2.price_cents ASC, v2.created_at ASC LIMIT 1
     )
     ${where}
     ORDER BY p.featured DESC, p.created_at DESC, p.name ASC
     LIMIT 200`,
    args
  );
  return result.rows.map((row) => mapProductRow(row as DbRow));
}

export async function getProduct(slugOrId: string, includeAdmin = false) {
  const result = await executeSql(
    `SELECT p.id, p.category_id AS categoryId, c.name AS categoryName, c.slug AS categorySlug,
      p.name, p.slug, p.summary, p.description, p.material, p.dimensions,
      p.weight_grams AS weightGrams, p.status, p.seo_title AS seoTitle,
      p.seo_description AS seoDescription, p.featured, p.is_sample AS isSample, p.revision
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE (p.slug = ? OR p.id = ?) ${includeAdmin ? "" : "AND p.status = 'published'"}
     LIMIT 1`,
    [slugOrId, slugOrId]
  );
  const first = result.rows[0] as DbRow | undefined;
  if (!first) throw new DatabaseError("DATABASE_QUERY_FAILED", "Product not found", 404);

  const [variantResult, imageResult] = await Promise.all([
    executeSql(
      `SELECT id, name, sku, price_cents AS priceCents,
        compare_at_price_cents AS compareAtPriceCents, stock_mode AS stockMode,
        quantity_on_hand AS quantityOnHand, quantity_reserved AS quantityReserved,
        low_stock_threshold AS lowStockThreshold, lead_time_days AS leadTimeDays, active
       FROM product_variants WHERE product_id = ?
       ${includeAdmin ? "" : "AND active = 1"}
       ORDER BY price_cents ASC, created_at ASC`,
      [rowString(first, "id")]
    ),
    executeSql(
      `SELECT pi.id, pi.media_asset_id AS mediaAssetId,
        COALESCE(ma.url, pi.image_url, '') AS url, pi.alt_text AS altText,
        pi.focal_x AS focalX, pi.focal_y AS focalY, pi.sort_order AS sortOrder, pi.is_cover AS isCover
       FROM product_images pi LEFT JOIN media_assets ma ON ma.id = pi.media_asset_id
       WHERE pi.product_id = ? ORDER BY pi.is_cover DESC, pi.sort_order ASC`,
      [rowString(first, "id")]
    )
  ]);

  return {
    ...mapProductRow({
      ...first,
      coverImage: (imageResult.rows[0] as DbRow | undefined)?.url ?? "",
      coverAlt: (imageResult.rows[0] as DbRow | undefined)?.altText ?? "",
      focalX: (imageResult.rows[0] as DbRow | undefined)?.focalX ?? 50,
      focalY: (imageResult.rows[0] as DbRow | undefined)?.focalY ?? 50,
      priceCents: (variantResult.rows[0] as DbRow | undefined)?.priceCents ?? 0,
      compareAtPriceCents: (variantResult.rows[0] as DbRow | undefined)?.compareAtPriceCents ?? null,
      stockMode: (variantResult.rows[0] as DbRow | undefined)?.stockMode ?? "tracked",
      quantityOnHand: (variantResult.rows[0] as DbRow | undefined)?.quantityOnHand ?? 0,
      quantityReserved: (variantResult.rows[0] as DbRow | undefined)?.quantityReserved ?? 0,
      leadTimeDays: (variantResult.rows[0] as DbRow | undefined)?.leadTimeDays ?? null
    }),
    variants: variantResult.rows.map((row) => {
      const item = row as DbRow;
      const quantityOnHand = rowNumber(item, "quantityOnHand");
      const quantityReserved = rowNumber(item, "quantityReserved");
      return {
        id: rowString(item, "id"),
        name: rowString(item, "name"),
        sku: rowString(item, "sku"),
        priceCents: rowNumber(item, "priceCents"),
        compareAtPriceCents: item.compareAtPriceCents === null ? null : rowNumber(item, "compareAtPriceCents"),
        stockMode: rowString(item, "stockMode") as StockMode,
        quantityOnHand,
        quantityReserved,
        availableQuantity: Math.max(0, quantityOnHand - quantityReserved),
        lowStockThreshold: rowNumber(item, "lowStockThreshold"),
        leadTimeDays: item.leadTimeDays === null ? null : rowNumber(item, "leadTimeDays"),
        active: rowBoolean(item, "active")
      };
    }),
    images: imageResult.rows.map((row) => {
      const item = row as DbRow;
      return {
        id: rowString(item, "id"),
        mediaAssetId: rowString(item, "mediaAssetId") || null,
        url: rowString(item, "url"),
        altText: rowString(item, "altText"),
        focalX: rowNumber(item, "focalX"),
        focalY: rowNumber(item, "focalY"),
        sortOrder: rowNumber(item, "sortOrder"),
        isCover: rowBoolean(item, "isCover")
      };
    })
  };
}

export async function getSettings() {
  const result = await executeSql("SELECT key, value FROM site_settings ORDER BY key");
  return Object.fromEntries(result.rows.map((row) => [rowString(row as DbRow, "key"), rowString(row as DbRow, "value")]));
}

export async function updateSettings(values: Record<string, string>) {
  const db = getDb();
  const entries = Object.entries(values).slice(0, 120);
  await db.transaction(async (tx) => {
    for (const [key, value] of entries) {
      await tx
        .insert(siteSettings)
        .values({ key, value: value.slice(0, 20000), updatedAt: nowIso() })
        .onConflictDoUpdate({ target: siteSettings.key, set: { value: value.slice(0, 20000), updatedAt: nowIso() } });
    }
  });
  return getSettings();
}

export async function subscribeNewsletter(input: { email: string; name?: string; consent: boolean }) {
  const email = input.email.trim().toLowerCase();
  const existing = await getDb().query.newsletterSubscribers.findFirst({
    where: eq(newsletterSubscribers.email, email)
  });
  if (existing?.status === "subscribed") return { subscriber: existing, alreadySubscribed: true };
  const values = {
    id: existing?.id ?? uid("subscriber"),
    email,
    name: input.name?.trim().slice(0, 120) ?? "",
    consent: input.consent,
    status: "subscribed" as const,
    updatedAt: nowIso()
  };
  const rows = existing
    ? await getDb().update(newsletterSubscribers).set(values).where(eq(newsletterSubscribers.id, existing.id)).returning()
    : await getDb().insert(newsletterSubscribers).values({ ...values, createdAt: nowIso() }).returning();
  return { subscriber: rows[0], alreadySubscribed: false };
}

export async function createInquiry(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}) {
  const rows = await getDb()
    .insert(inquiries)
    .values({
      id: uid("inquiry"),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone?.trim() ?? "",
      subject: input.subject.trim(),
      message: input.message.trim(),
      status: "new",
      createdAt: nowIso(),
      updatedAt: nowIso()
    })
    .returning();
  return rows[0];
}

async function activeCartId(userId: string) {
  const existing = await getDb().query.carts.findFirst({
    where: and(eq(carts.userId, userId), eq(carts.status, "active"))
  });
  if (existing) return existing.id;
  const id = uid("cart");
  await getDb().insert(carts).values({ id, userId, status: "active", createdAt: nowIso(), updatedAt: nowIso() });
  return id;
}

export async function getCart(userId: string) {
  const cartId = await activeCartId(userId);
  const result = await executeSql(
    `SELECT ci.id, ci.quantity, v.id AS variantId, v.name AS variantName, v.sku,
      v.price_cents AS priceCents, v.stock_mode AS stockMode,
      v.quantity_on_hand AS quantityOnHand, v.quantity_reserved AS quantityReserved,
      v.lead_time_days AS leadTimeDays, p.id AS productId, p.name AS productName,
      p.slug AS productSlug, p.status AS productStatus,
      COALESCE(ma.url, pi.image_url, '') AS imageUrl, COALESCE(pi.alt_text, p.name) AS imageAlt
     FROM cart_items ci
     JOIN product_variants v ON v.id = ci.variant_id
     JOIN products p ON p.id = v.product_id
     LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_cover = 1
     LEFT JOIN media_assets ma ON ma.id = pi.media_asset_id
     WHERE ci.cart_id = ? ORDER BY ci.created_at ASC`,
    [cartId]
  );
  const items = result.rows.map((row) => {
    const item = row as DbRow;
    const quantity = rowNumber(item, "quantity");
    const priceCents = rowNumber(item, "priceCents");
    return {
      id: rowString(item, "id"),
      quantity,
      variantId: rowString(item, "variantId"),
      variantName: rowString(item, "variantName"),
      sku: rowString(item, "sku"),
      priceCents,
      lineTotalCents: quantity * priceCents,
      stockMode: rowString(item, "stockMode") as StockMode,
      availableQuantity: Math.max(0, rowNumber(item, "quantityOnHand") - rowNumber(item, "quantityReserved")),
      leadTimeDays: item.leadTimeDays === null ? null : rowNumber(item, "leadTimeDays"),
      productId: rowString(item, "productId"),
      productName: rowString(item, "productName"),
      productSlug: rowString(item, "productSlug"),
      productStatus: rowString(item, "productStatus"),
      imageUrl: rowString(item, "imageUrl"),
      imageAlt: rowString(item, "imageAlt")
    };
  });
  return { id: cartId, items, subtotalCents: items.reduce((sum, item) => sum + item.lineTotalCents, 0) };
}

export async function addCartItem(userId: string, variantId: string, quantity: number) {
  const variant = await getDb().query.productVariants.findFirst({ where: eq(productVariants.id, variantId) });
  if (!variant?.active) throw new DatabaseError("DATABASE_QUERY_FAILED", "Product option is unavailable", 409);
  const product = await getDb().query.products.findFirst({ where: eq(products.id, variant.productId) });
  if (!product || product.status !== "published") {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Product is unavailable", 409);
  }
  const cartId = await activeCartId(userId);
  const existing = await getDb().query.cartItems.findFirst({
    where: and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId))
  });
  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  if (variant.stockMode !== "made_to_order" && nextQuantity > variant.quantityOnHand - variant.quantityReserved) {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Requested quantity is not available", 409);
  }
  if (existing) {
    await getDb().update(cartItems).set({ quantity: nextQuantity, updatedAt: nowIso() }).where(eq(cartItems.id, existing.id));
  } else {
    await getDb().insert(cartItems).values({
      id: uid("cartitem"),
      cartId,
      variantId,
      quantity,
      createdAt: nowIso(),
      updatedAt: nowIso()
    });
  }
  return getCart(userId);
}

export async function updateCartItem(userId: string, itemId: string, quantity: number) {
  const cartId = await activeCartId(userId);
  const item = await getDb().query.cartItems.findFirst({
    where: and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId))
  });
  if (!item) throw new DatabaseError("DATABASE_QUERY_FAILED", "Cart item not found", 404);
  if (quantity <= 0) {
    await getDb().delete(cartItems).where(eq(cartItems.id, itemId));
    return getCart(userId);
  }
  const variant = await getDb().query.productVariants.findFirst({ where: eq(productVariants.id, item.variantId) });
  if (!variant) throw new DatabaseError("DATABASE_QUERY_FAILED", "Product option is unavailable", 409);
  if (variant.stockMode !== "made_to_order" && quantity > variant.quantityOnHand - variant.quantityReserved) {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Requested quantity is not available", 409);
  }
  await getDb().update(cartItems).set({ quantity, updatedAt: nowIso() }).where(eq(cartItems.id, itemId));
  return getCart(userId);
}

export async function removeCartItem(userId: string, itemId: string) {
  const cartId = await activeCartId(userId);
  await getDb().delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId)));
  return getCart(userId);
}

export async function getExchangeRate(baseInput: string, quoteInput: string) {
  const base = baseInput.toUpperCase();
  const quote = quoteInput.toUpperCase();
  if (!CURRENCY_CODES.has(base) || !CURRENCY_CODES.has(quote)) {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Unsupported currency", 400);
  }
  if (base === quote) return { base, quote, rate: 1, date: new Date().toISOString().slice(0, 10), source: "base" };
  const key = `${base}:${quote}`;
  const cached = rateCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return { base, quote, rate: cached.rate, date: cached.date, source: "cache" };
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`https://api.frankfurter.dev/v2/rate/${base}/${quote}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`rate service returned ${response.status}`);
    const payload = (await response.json()) as { rate?: unknown; date?: unknown };
    const rate = Number(payload.rate);
    if (!Number.isFinite(rate) || rate <= 0) throw new Error("invalid rate");
    const date = typeof payload.date === "string" ? payload.date : new Date().toISOString().slice(0, 10);
    rateCache.set(key, { rate, date, expiresAt: Date.now() + 6 * 60 * 60 * 1000 });
    return { base, quote, rate, date, source: "frankfurter" };
  } catch {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Currency conversion is temporarily unavailable", 503);
  } finally {
    clearTimeout(timeout);
  }
}

type CheckoutInput = {
  customerName: string;
  customerEmail: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
  };
  customerNote?: string;
  discountCode?: string;
  displayCurrency: string;
};

async function findDiscount(
  userId: string,
  subtotalCents: number,
  items: Array<{ productId: string; categoryId: string | null; lineTotalCents: number }>,
  code?: string
) {
  const current = nowIso();
  let codeClause = "kind = 'automatic'";
  if (code?.trim()) {
    codeClause = "kind = 'code' AND upper(code) = ?";
  }
  const result = await executeSql(
    `SELECT * FROM discounts
     WHERE active = 1 AND ${codeClause}
       AND (starts_at IS NULL OR starts_at <= ?)
       AND (ends_at IS NULL OR ends_at >= ?)
     ORDER BY created_at ASC`,
    code?.trim() ? [code.trim().toUpperCase(), current, current] : [current, current]
  );
  let best: { id: string; code: string | null; amount: number } | null = null;
  for (const raw of result.rows) {
    const row = raw as DbRow;
    if (subtotalCents < rowNumber(row, "minimum_subtotal_cents")) continue;
    const maximumUses = row.maximum_uses === null ? null : rowNumber(row, "maximum_uses");
    if (maximumUses !== null && rowNumber(row, "used_count") >= maximumUses) continue;
    const perCustomerLimit = row.per_customer_limit === null ? null : rowNumber(row, "per_customer_limit");
    if (perCustomerLimit !== null) {
      const used = await executeSql(
        "SELECT COUNT(*) AS count FROM orders WHERE user_id = ? AND discount_code = ?",
        [userId, rowString(row, "code")]
      );
      if (rowNumber(used.rows[0] as DbRow, "count") >= perCustomerLimit) continue;
    }
    const targetType = rowString(row, "target_type");
    const targetIds = parseJsonArray(rowString(row, "target_ids_json"));
    const eligibleSubtotal = items
      .filter((item) =>
        targetType === "all" ||
        (targetType === "product" && targetIds.includes(item.productId)) ||
        (targetType === "category" && item.categoryId !== null && targetIds.includes(item.categoryId))
      )
      .reduce((sum, item) => sum + item.lineTotalCents, 0);
    if (eligibleSubtotal <= 0) continue;
    const amount =
      rowString(row, "value_type") === "percentage"
        ? Math.round((eligibleSubtotal * Math.min(100, rowNumber(row, "value"))) / 100)
        : Math.min(eligibleSubtotal, rowNumber(row, "value"));
    if (!best || amount > best.amount) {
      best = { id: rowString(row, "id"), code: rowString(row, "code") || null, amount };
    }
  }
  return best;
}

export async function checkoutCart(userId: string, input: CheckoutInput) {
  const settings = await getSettings();
  const shippingConfig = getShippingConfig(settings);
  const baseCurrency = (settings.currency || "USD").toUpperCase();
  const displayCurrency = input.displayCurrency.toUpperCase();
  let rateInfo = { base: baseCurrency, quote: baseCurrency, rate: 1, date: new Date().toISOString().slice(0, 10), source: "base" };
  if (displayCurrency !== baseCurrency) {
    rateInfo = await getExchangeRate(baseCurrency, displayCurrency);
  }
  const cart = await getCart(userId);
  if (!cart.items.length) throw new DatabaseError("DATABASE_QUERY_FAILED", "Cart is empty", 409);

  const categoryRows = await executeSql(
    `SELECT p.id AS productId, p.category_id AS categoryId
     FROM products p WHERE p.id IN (${cart.items.map(() => "?").join(",")})`,
    cart.items.map((item) => item.productId)
  );
  const categoryByProduct = new Map(
    categoryRows.rows.map((row) => [rowString(row as DbRow, "productId"), rowString(row as DbRow, "categoryId") || null])
  );
  const discount = await findDiscount(
    userId,
    cart.subtotalCents,
    cart.items.map((item) => ({
      productId: item.productId,
      categoryId: categoryByProduct.get(item.productId) ?? null,
      lineTotalCents: item.lineTotalCents
    })),
    input.discountCode
  );

  const baseDiscountCents = discount?.amount ?? 0;
  const baseTotalCents = Math.max(0, cart.subtotalCents - baseDiscountCents);
  const preparationDays = Math.max(
    shippingConfig.readyHandlingDays,
    ...cart.items.map((item) =>
      item.stockMode === "made_to_order"
        ? item.leadTimeDays ?? shippingConfig.readyHandlingDays
        : shippingConfig.readyHandlingDays
    )
  );
  const deliveryEstimate = calculateShippingEstimate(
    settings,
    input.shippingAddress.country,
    preparationDays
  );
  const convert = (value: number) => Math.round(value * rateInfo.rate);
  const orderId = uid("order");
  const orderNumber = `SP-${new Date().toISOString().slice(0, 10).split("-").join("")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const db = getDb();

  await db.transaction(async (tx) => {
    for (const item of cart.items) {
      const variant = await tx.query.productVariants.findFirst({ where: eq(productVariants.id, item.variantId) });
      if (!variant?.active) throw new DatabaseError("DATABASE_QUERY_FAILED", `${item.productName} is unavailable`, 409);
      if (variant.stockMode !== "made_to_order") {
        const available = variant.quantityOnHand - variant.quantityReserved;
        if (item.quantity > available) {
          throw new DatabaseError("DATABASE_QUERY_FAILED", `${item.productName} no longer has enough stock`, 409);
        }
        await tx
          .update(productVariants)
          .set({ quantityReserved: variant.quantityReserved + item.quantity, updatedAt: nowIso() })
          .where(eq(productVariants.id, variant.id));
      }
    }

    await tx.insert(orders).values({
      id: orderId,
      orderNumber,
      userId,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      shippingAddressJson: JSON.stringify({
        ...input.shippingAddress,
        deliveryEstimate
      }),
      status: "pending_payment",
      baseCurrency,
      baseSubtotalCents: cart.subtotalCents,
      currency: displayCurrency,
      exchangeRate: String(rateInfo.rate),
      rateAsOf: rateInfo.date,
      subtotalCents: convert(cart.subtotalCents),
      discountCents: convert(baseDiscountCents),
      totalCents: convert(baseTotalCents),
      discountCode: discount?.code ?? null,
      customerNote: input.customerNote?.trim() ?? "",
      createdAt: nowIso(),
      updatedAt: nowIso()
    });

    await tx.insert(orderItems).values(
      cart.items.map((item) => ({
        id: uid("orderitem"),
        orderId,
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        variantName: item.variantName,
        sku: item.sku,
        stockMode: item.stockMode,
        quantity: item.quantity,
        baseUnitPriceCents: item.priceCents,
        unitPriceCents: convert(item.priceCents),
        lineTotalCents: convert(item.lineTotalCents)
      }))
    );
    await tx.update(carts).set({ status: "converted", updatedAt: nowIso() }).where(eq(carts.id, cart.id));
    if (discount) {
      await tx.update(discounts).set({ usedCount: sql`${discounts.usedCount} + 1`, updatedAt: nowIso() }).where(eq(discounts.id, discount.id));
    }
  });

  return getOrder(userId, orderId, false);
}

export async function listOrders(userId: string, admin = false) {
  const result = await executeSql(
    `SELECT id, order_number AS orderNumber, user_id AS userId, customer_name AS customerName,
      customer_email AS customerEmail, shipping_address_json AS shippingAddressJson,
      status, base_currency AS baseCurrency, currency,
      exchange_rate AS exchangeRate, rate_as_of AS rateAsOf, subtotal_cents AS subtotalCents,
      discount_cents AS discountCents, total_cents AS totalCents, discount_code AS discountCode,
      created_at AS createdAt, updated_at AS updatedAt
     FROM orders ${admin ? "" : "WHERE user_id = ?"}
     ORDER BY created_at DESC LIMIT 200`,
    admin ? [] : [userId]
  );
  return result.rows.map((row) => {
    const item = row as DbRow;
    return {
      id: rowString(item, "id"),
      orderNumber: rowString(item, "orderNumber"),
      userId: rowString(item, "userId"),
      customerName: rowString(item, "customerName"),
      customerEmail: rowString(item, "customerEmail"),
      shippingAddress: parseJsonObject(rowString(item, "shippingAddressJson")),
      status: rowString(item, "status") as OrderStatus,
      baseCurrency: rowString(item, "baseCurrency"),
      currency: rowString(item, "currency"),
      exchangeRate: rowString(item, "exchangeRate"),
      rateAsOf: rowString(item, "rateAsOf"),
      subtotalCents: rowNumber(item, "subtotalCents"),
      discountCents: rowNumber(item, "discountCents"),
      totalCents: rowNumber(item, "totalCents"),
      discountCode: rowString(item, "discountCode") || null,
      createdAt: rowString(item, "createdAt"),
      updatedAt: rowString(item, "updatedAt")
    };
  });
}

export async function getOrder(userId: string, id: string, admin: boolean) {
  const result = await executeSql(
    `SELECT id, order_number AS orderNumber, user_id AS userId, customer_name AS customerName,
      customer_email AS customerEmail, shipping_address_json AS shippingAddressJson,
      status, base_currency AS baseCurrency, currency, exchange_rate AS exchangeRate,
      rate_as_of AS rateAsOf, subtotal_cents AS subtotalCents, discount_cents AS discountCents,
      total_cents AS totalCents, discount_code AS discountCode, customer_note AS customerNote,
      created_at AS createdAt, updated_at AS updatedAt
     FROM orders WHERE id = ? ${admin ? "" : "AND user_id = ?"} LIMIT 1`,
    admin ? [id] : [id, userId]
  );
  const order = result.rows[0] as DbRow | undefined;
  if (!order) throw new DatabaseError("DATABASE_QUERY_FAILED", "Order not found", 404);
  const items = await executeSql(
    `SELECT id, product_id AS productId, variant_id AS variantId, product_name AS productName,
      variant_name AS variantName, sku, stock_mode AS stockMode, quantity,
      base_unit_price_cents AS baseUnitPriceCents, unit_price_cents AS unitPriceCents,
      line_total_cents AS lineTotalCents FROM order_items WHERE order_id = ?`,
    [id]
  );
  return {
    id: rowString(order, "id"),
    orderNumber: rowString(order, "orderNumber"),
    userId: rowString(order, "userId"),
    customerName: rowString(order, "customerName"),
    customerEmail: rowString(order, "customerEmail"),
    shippingAddress: parseJsonObject(rowString(order, "shippingAddressJson")),
    status: rowString(order, "status") as OrderStatus,
    baseCurrency: rowString(order, "baseCurrency"),
    currency: rowString(order, "currency"),
    exchangeRate: rowString(order, "exchangeRate"),
    rateAsOf: rowString(order, "rateAsOf"),
    subtotalCents: rowNumber(order, "subtotalCents"),
    discountCents: rowNumber(order, "discountCents"),
    totalCents: rowNumber(order, "totalCents"),
    discountCode: rowString(order, "discountCode") || null,
    customerNote: rowString(order, "customerNote"),
    createdAt: rowString(order, "createdAt"),
    updatedAt: rowString(order, "updatedAt"),
    items: items.rows.map((row) => {
      const item = row as DbRow;
      return {
        id: rowString(item, "id"),
        productId: rowString(item, "productId"),
        variantId: rowString(item, "variantId"),
        productName: rowString(item, "productName"),
        variantName: rowString(item, "variantName"),
        sku: rowString(item, "sku"),
        stockMode: rowString(item, "stockMode"),
        quantity: rowNumber(item, "quantity"),
        baseUnitPriceCents: rowNumber(item, "baseUnitPriceCents"),
        unitPriceCents: rowNumber(item, "unitPriceCents"),
        lineTotalCents: rowNumber(item, "lineTotalCents")
      };
    })
  };
}

export async function getAdminBootstrapState(currentUserId: string) {
  const result = await executeSql("SELECT COUNT(*) AS count FROM user WHERE role = 'admin'");
  const current = await getDb().query.user.findFirst({ where: eq(user.id, currentUserId) });
  return {
    hasAdmin: rowNumber(result.rows[0] as DbRow, "count") > 0,
    currentRole: current?.role === "admin" ? "admin" : "user",
    emailVerified: Boolean(current?.emailVerified)
  };
}

export async function claimFirstAdmin(currentUserId: string) {
  const current = await getDb().query.user.findFirst({ where: eq(user.id, currentUserId) });
  if (!current?.emailVerified) throw new DatabaseError("DATABASE_QUERY_FAILED", "Verify your email first", 403);
  const state = await getAdminBootstrapState(currentUserId);
  if (state.currentRole === "admin") return state;
  if (state.hasAdmin) throw new DatabaseError("DATABASE_QUERY_FAILED", "An administrator already exists", 409);
  await getDb().update(user).set({ role: "admin", updatedAt: new Date() }).where(eq(user.id, currentUserId));
  return getAdminBootstrapState(currentUserId);
}

export async function adminDashboard() {
  const result = await executeSql(
    `SELECT
      (SELECT COUNT(*) FROM products) AS products,
      (SELECT COUNT(*) FROM products WHERE status = 'published') AS publishedProducts,
      (SELECT COUNT(*) FROM orders) AS orders,
      (SELECT COUNT(*) FROM orders WHERE status = 'pending_payment') AS pendingOrders,
      (SELECT COUNT(*) FROM newsletter_subscribers WHERE status = 'subscribed') AS subscribers,
      (SELECT COUNT(*) FROM inquiries WHERE status = 'new') AS newInquiries,
      (SELECT COUNT(*) FROM product_variants
        WHERE active = 1 AND stock_mode != 'made_to_order'
        AND quantity_on_hand - quantity_reserved <= low_stock_threshold) AS lowStock`
  );
  return result.rows[0] ?? {};
}

export async function saveProduct(input: ProductInput) {
  const db = getDb();
  const id = input.id ?? uid("product");
  const slug = normalizeSlug(input.slug || input.name);
  if (!slug) throw new DatabaseError("DATABASE_QUERY_FAILED", "Product slug is required", 400);
  await db.transaction(async (tx) => {
    const existing = input.id ? await tx.query.products.findFirst({ where: eq(products.id, input.id) }) : null;
    const values = {
      categoryId: input.categoryId,
      name: input.name.trim(),
      slug,
      summary: input.summary.trim(),
      description: input.description.trim(),
      material: input.material.trim(),
      dimensions: input.dimensions.trim(),
      weightGrams: input.weightGrams,
      status: input.status,
      seoTitle: input.seoTitle.trim(),
      seoDescription: input.seoDescription.trim(),
      featured: input.featured,
      isSample: input.isSample ?? false,
      revision: (existing?.revision ?? 0) + 1,
      updatedAt: nowIso()
    };
    if (existing) {
      await tx.update(products).set(values).where(eq(products.id, id));
    } else {
      await tx.insert(products).values({ id, ...values, createdAt: nowIso() });
    }

    await tx
      .update(productVariants)
      .set({ active: false, updatedAt: nowIso() })
      .where(eq(productVariants.productId, id));

    for (const variant of input.variants) {
      const variantId = variant.id ?? uid("variant");
      const existingVariant = variant.id
        ? await tx.query.productVariants.findFirst({ where: eq(productVariants.id, variant.id) })
        : null;
      const variantValues = {
        productId: id,
        name: variant.name.trim(),
        sku: variant.sku.trim().toUpperCase(),
        priceCents: variant.priceCents,
        compareAtPriceCents: variant.compareAtPriceCents,
        stockMode: variant.stockMode,
        quantityOnHand: variant.stockMode === "unique" ? Math.min(1, variant.quantityOnHand) : variant.quantityOnHand,
        lowStockThreshold: variant.lowStockThreshold,
        leadTimeDays: variant.stockMode === "made_to_order" ? variant.leadTimeDays : null,
        active: variant.active,
        updatedAt: nowIso()
      };
      if (existingVariant) {
        await tx.update(productVariants).set(variantValues).where(eq(productVariants.id, variantId));
      } else {
        await tx.insert(productVariants).values({
          id: variantId,
          ...variantValues,
          quantityReserved: 0,
          createdAt: nowIso()
        });
      }
    }
  });
  return getProduct(id, true);
}

export async function addProductImage(productId: string, input: {
  imageUrl: string;
  altText: string;
  focalX: number;
  focalY: number;
  isCover: boolean;
}) {
  const db = getDb();
  const product = await db.query.products.findFirst({ where: eq(products.id, productId) });
  if (!product) throw new DatabaseError("DATABASE_QUERY_FAILED", "Product not found", 404);
  await db.transaction(async (tx) => {
    if (input.isCover) {
      await tx.update(productImages).set({ isCover: false }).where(eq(productImages.productId, productId));
    }
    const orderRows = await tx.select({ max: sql<number>`COALESCE(MAX(${productImages.sortOrder}), -1)` }).from(productImages).where(eq(productImages.productId, productId));
    await tx.insert(productImages).values({
      id: uid("image"),
      productId,
      mediaAssetId: null,
      imageUrl: input.imageUrl,
      altText: input.altText.trim(),
      focalX: input.focalX,
      focalY: input.focalY,
      sortOrder: Number(orderRows[0]?.max ?? -1) + 1,
      isCover: input.isCover,
      createdAt: nowIso()
    });
    await tx.update(products).set({ revision: sql`${products.revision} + 1`, updatedAt: nowIso() }).where(eq(products.id, productId));
  });
  return getProduct(productId, true);
}

export async function deleteProductImage(productId: string, imageId: string) {
  await getDb().delete(productImages).where(and(eq(productImages.id, imageId), eq(productImages.productId, productId)));
  return getProduct(productId, true);
}

export async function updateProductImage(productId: string, imageId: string, input: {
  altText: string;
  focalX: number;
  focalY: number;
  sortOrder: number;
  isCover: boolean;
}) {
  const db = getDb();
  const image = await db.query.productImages.findFirst({
    where: and(eq(productImages.id, imageId), eq(productImages.productId, productId))
  });
  if (!image) throw new DatabaseError("DATABASE_QUERY_FAILED", "Product image not found", 404);
  await db.transaction(async (tx) => {
    if (input.isCover) {
      await tx.update(productImages).set({ isCover: false }).where(eq(productImages.productId, productId));
    }
    await tx
      .update(productImages)
      .set({
        altText: input.altText.trim(),
        focalX: input.focalX,
        focalY: input.focalY,
        sortOrder: input.sortOrder,
        isCover: input.isCover
      })
      .where(and(eq(productImages.id, imageId), eq(productImages.productId, productId)));
    await tx.update(products).set({ revision: sql`${products.revision} + 1`, updatedAt: nowIso() }).where(eq(products.id, productId));
  });
  return getProduct(productId, true);
}

export async function updateOrderStatus(id: string, nextStatus: OrderStatus) {
  const db = getDb();
  const order = await db.query.orders.findFirst({ where: eq(orders.id, id) });
  if (!order) throw new DatabaseError("DATABASE_QUERY_FAILED", "Order not found", 404);
  if (order.status === "cancelled" && nextStatus !== "cancelled") {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Cancelled orders cannot be reopened", 409);
  }
  if ((order.status === "shipped" || order.status === "completed") && nextStatus === "cancelled") {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Shipped or completed orders cannot be cancelled", 409);
  }
  await db.transaction(async (tx) => {
    if (nextStatus === "cancelled" && order.status !== "cancelled") {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
      for (const item of items) {
        if (item.stockMode === "made_to_order") continue;
        const variant = await tx.query.productVariants.findFirst({ where: eq(productVariants.id, item.variantId) });
        if (variant) {
          await tx
            .update(productVariants)
            .set({ quantityReserved: Math.max(0, variant.quantityReserved - item.quantity), updatedAt: nowIso() })
            .where(eq(productVariants.id, variant.id));
        }
      }
    }
    await tx.update(orders).set({ status: nextStatus, updatedAt: nowIso() }).where(eq(orders.id, id));
  });
  return getOrder("", id, true);
}

export async function listDiscounts() {
  const rows = await getDb().select().from(discounts).orderBy(desc(discounts.createdAt));
  return rows.map((item) => ({ ...item, targetIds: parseJsonArray(item.targetIdsJson) }));
}

export async function saveDiscount(input: DiscountInput) {
  const id = input.id ?? uid("discount");
  const values = {
    name: input.name.trim(),
    code: input.kind === "code" ? input.code?.trim().toUpperCase() || null : null,
    kind: input.kind,
    valueType: input.valueType,
    value: input.value,
    minimumSubtotalCents: input.minimumSubtotalCents,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    maximumUses: input.maximumUses,
    perCustomerLimit: input.perCustomerLimit,
    targetType: input.targetType,
    targetIdsJson: JSON.stringify(input.targetIds),
    active: input.active,
    updatedAt: nowIso()
  };
  const existing = input.id ? await getDb().query.discounts.findFirst({ where: eq(discounts.id, input.id) }) : null;
  if (existing) {
    await getDb().update(discounts).set(values).where(eq(discounts.id, id));
  } else {
    await getDb().insert(discounts).values({ id, ...values, usedCount: 0, createdAt: nowIso() });
  }
  return listDiscounts();
}

export async function adminPeopleAndMessages() {
  const [customers, subscribers, messages] = await Promise.all([
    getDb().select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      role: user.role,
      createdAt: user.createdAt
    }).from(user).orderBy(desc(user.createdAt)).limit(200),
    getDb().select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt)).limit(200),
    getDb().select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(200)
  ]);
  return { customers, subscribers, inquiries: messages };
}

export async function updateInquiryStatus(id: string, status: "new" | "in_progress" | "resolved") {
  const rows = await getDb()
    .update(inquiries)
    .set({ status, updatedAt: nowIso() })
    .where(eq(inquiries.id, id))
    .returning();
  if (!rows[0]) throw new DatabaseError("DATABASE_QUERY_FAILED", "Enquiry not found", 404);
  return rows[0];
}
