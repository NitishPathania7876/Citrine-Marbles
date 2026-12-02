import { apiFetch } from "@/lib/api";
import type { ShippingEstimate } from "@repo/shared/shipping";

export type StockMode = "tracked" | "unique" | "made_to_order";
export type ProductStatus = "draft" | "published" | "archived";
export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled";

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  active: boolean;
};

export type ProductSummary = {
  id: string;
  categoryId: string | null;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  material: string;
  dimensions: string;
  weightGrams: number | null;
  status: ProductStatus;
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
  isSample: boolean;
  revision: number;
  coverImage: string;
  coverAlt: string;
  focalX: number;
  focalY: number;
  priceCents: number;
  compareAtPriceCents: number | null;
  stockMode: StockMode;
  quantityOnHand: number;
  quantityReserved: number;
  availableQuantity: number;
  leadTimeDays: number | null;
};

export type ProductVariant = {
  id: string;
  name: string;
  sku: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  stockMode: StockMode;
  quantityOnHand: number;
  quantityReserved: number;
  availableQuantity: number;
  lowStockThreshold: number;
  leadTimeDays: number | null;
  active: boolean;
};

export type ProductImage = {
  id: string;
  mediaAssetId: string | null;
  url: string;
  altText: string;
  focalX: number;
  focalY: number;
  sortOrder: number;
  isCover: boolean;
};

export type Product = ProductSummary & {
  variants: ProductVariant[];
  images: ProductImage[];
};

export type CartItem = {
  id: string;
  quantity: number;
  variantId: string;
  variantName: string;
  sku: string;
  priceCents: number;
  lineTotalCents: number;
  stockMode: StockMode;
  availableQuantity: number;
  leadTimeDays: number | null;
  productId: string;
  productName: string;
  productSlug: string;
  productStatus: string;
  imageUrl: string;
  imageAlt: string;
};

export type Cart = { id: string; items: CartItem[]; subtotalCents: number };

export type OrderShippingAddress = {
  line1: string;
  line2?: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  deliveryEstimate?: ShippingEstimate | null;
};

export type Order = {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  status: OrderStatus;
  baseCurrency: string;
  currency: string;
  exchangeRate: string;
  rateAsOf: string;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  discountCode: string | null;
  createdAt: string;
  updatedAt: string;
  customerNote?: string;
  shippingAddress?: OrderShippingAddress;
  items?: Array<{
    id: string;
    productId: string;
    variantId: string;
    productName: string;
    variantName: string;
    sku: string;
    stockMode: string;
    quantity: number;
    baseUnitPriceCents: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }>;
};

export type StoreSettings = Record<string, string>;

type ApiEnvelope<T> = { ok: true; data: T } | { ok: false; error?: { message?: string } };

async function request<T>(path: string, init?: RequestInit & { auth?: boolean }): Promise<T> {
  const response = await apiFetch(path, init);
  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok || !payload?.ok) {
    throw new Error(payload && !payload.ok ? payload.error?.message || "Request failed" : "Request failed");
  }
  return payload.data;
}

export async function getCatalog(params?: { category?: string; featured?: boolean; search?: string }) {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.featured) query.set("featured", "true");
  if (params?.search) query.set("search", params.search);
  return request<{ categories: Category[]; products: ProductSummary[] }>(
    `/catalog${query.size ? `?${query.toString()}` : ""}`,
    { auth: false }
  );
}

export async function getProduct(slug: string) {
  return request<{ product: Product }>(`/catalog/products/${encodeURIComponent(slug)}`, { auth: false });
}

export async function getPublicSettings() {
  return request<{ settings: StoreSettings }>("/public/settings", { auth: false });
}

export async function getRate(base: string, quote: string) {
  return request<{ rate: { base: string; quote: string; rate: number; date: string; source: string } }>(
    `/public/rates?base=${encodeURIComponent(base)}&quote=${encodeURIComponent(quote)}`,
    { auth: false }
  );
}

export async function addToCart(variantId: string, quantity: number) {
  return request<{ cart: Cart }>("/cart/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ variantId, quantity })
  });
}

export async function getCart() {
  return request<{ cart: Cart }>("/cart");
}

export async function updateCartItem(id: string, quantity: number) {
  return request<{ cart: Cart }>(`/cart/items/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity })
  });
}

export async function removeCartItem(id: string) {
  return request<{ cart: Cart }>(`/cart/items/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function submitOrder(input: {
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
}) {
  return request<{ order: Order }>("/cart/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export async function getOrders() {
  return request<{ orders: Order[] }>("/orders");
}

export async function subscribe(input: { email: string; name?: string; consent: true }) {
  return request<{ subscriber: unknown; alreadySubscribed: boolean }>("/public/newsletter", {
    method: "POST",
    auth: false,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export async function sendInquiry(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}) {
  return request<{ inquiry: unknown }>("/public/inquiries", {
    method: "POST",
    auth: false,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export async function adminRequest<T>(path: string, init?: RequestInit) {
  return request<T>(`/admin${path}`, init);
}

export async function uploadStoreImage(file: File) {
  const body = new FormData();
  body.set("file", file);
  body.set("path", `stoneplatter/products/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]+/g, "-")}`);
  return request<{ file: { id: string; downloadUrl: string; fileName: string } }>("/storage", {
    method: "POST",
    body
  });
}
