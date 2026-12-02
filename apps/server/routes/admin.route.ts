import { Hono, type Context } from "hono";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@repo/shared/http";
import { DatabaseError } from "../_core/db";
import { adminRoute, protectedRoute } from "../_core/route-helpers";
import {
  addProductImage,
  adminDashboard,
  adminPeopleAndMessages,
  claimFirstAdmin,
  deleteProductImage,
  getAdminBootstrapState,
  getOrder,
  getProduct,
  getSettings,
  listCategories,
  listDiscounts,
  listOrders,
  listProducts,
  saveCategory,
  saveDiscount,
  saveProduct,
  updateProductImage,
  updateInquiryStatus,
  updateOrderStatus,
  updateSettings
} from "../services/stoneplatter";

export const adminRouter = new Hono();

const VariantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  sku: z.string().trim().min(2).max(80),
  priceCents: z.number().int().min(0).max(100000000),
  compareAtPriceCents: z.number().int().min(0).max(100000000).nullable(),
  stockMode: z.enum(["tracked", "unique", "made_to_order"]),
  quantityOnHand: z.number().int().min(0).max(1000000),
  lowStockThreshold: z.number().int().min(0).max(1000000),
  leadTimeDays: z.number().int().min(1).max(365).nullable(),
  active: z.boolean()
});

const ProductSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().nullable(),
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(120).optional(),
  summary: z.string().trim().max(300),
  description: z.string().trim().max(10000),
  material: z.string().trim().max(300),
  dimensions: z.string().trim().max(300),
  weightGrams: z.number().int().min(0).max(10000000).nullable(),
  status: z.enum(["draft", "published", "archived"]),
  seoTitle: z.string().trim().max(120),
  seoDescription: z.string().trim().max(300),
  featured: z.boolean(),
  isSample: z.boolean().optional(),
  variants: z.array(VariantSchema).min(1).max(50)
});

const ProductImageSchema = z.object({
  imageUrl: z.string().trim().url().max(3000),
  altText: z.string().trim().min(2).max(300),
  focalX: z.number().int().min(0).max(100),
  focalY: z.number().int().min(0).max(100),
  isCover: z.boolean()
});

const ProductImageUpdateSchema = z.object({
  altText: z.string().trim().min(2).max(300),
  focalX: z.number().int().min(0).max(100),
  focalY: z.number().int().min(0).max(100),
  sortOrder: z.number().int().min(0).max(1000),
  isCover: z.boolean()
});

const CategorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1000),
  seoTitle: z.string().trim().max(120),
  seoDescription: z.string().trim().max(300),
  sortOrder: z.number().int().min(0).max(10000),
  active: z.boolean()
});

const DiscountSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(160),
  code: z.string().trim().max(60).nullable(),
  kind: z.enum(["code", "automatic"]),
  valueType: z.enum(["percentage", "fixed"]),
  value: z.number().int().min(1).max(100000000),
  minimumSubtotalCents: z.number().int().min(0).max(100000000),
  startsAt: z.string().nullable(),
  endsAt: z.string().nullable(),
  maximumUses: z.number().int().min(1).nullable(),
  perCustomerLimit: z.number().int().min(1).nullable(),
  targetType: z.enum(["all", "category", "product"]),
  targetIds: z.array(z.string()).max(200),
  active: z.boolean()
});

const SettingsSchema = z.record(z.string(), z.string().max(20000));
const OrderStatusSchema = z.object({
  status: z.enum(["pending_payment", "confirmed", "processing", "shipped", "completed", "cancelled"])
});
const InquiryStatusSchema = z.object({ status: z.enum(["new", "in_progress", "resolved"]) });

function errorResponse(c: Context, error: unknown) {
  if (error instanceof DatabaseError) {
    return c.json(apiFailure(error.code, error.message), error.status as 400 | 403 | 404 | 409 | 500 | 502 | 503);
  }
  throw error;
}

adminRouter.get("/bootstrap-status", protectedRoute, async (c) => {
  try {
    return c.json(apiSuccess(await getAdminBootstrapState(c.var.currentUser.id)), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.post("/claim", protectedRoute, async (c) => {
  try {
    return c.json(apiSuccess(await claimFirstAdmin(c.var.currentUser.id)), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.get("/dashboard", adminRoute, async (c) => {
  try {
    return c.json(apiSuccess({ dashboard: await adminDashboard() }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.get("/catalog", adminRoute, async (c) => {
  try {
    const [availableCategories, availableProducts] = await Promise.all([
      listCategories(true),
      listProducts({ includeAdmin: true })
    ]);
    return c.json(apiSuccess({ categories: availableCategories, products: availableProducts }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.get("/products/:id", adminRoute, async (c) => {
  try {
    return c.json(apiSuccess({ product: await getProduct(c.req.param("id"), true) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.post("/categories", adminRoute, async (c) => {
  const parsed = CategorySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Complete the required category fields"), 400);
  try {
    return c.json(apiSuccess({ categories: await saveCategory(parsed.data) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.put("/categories/:id", adminRoute, async (c) => {
  const parsed = CategorySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Complete the required category fields"), 400);
  try {
    return c.json(apiSuccess({ categories: await saveCategory({ ...parsed.data, id: c.req.param("id") }) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.post("/products", adminRoute, async (c) => {
  const parsed = ProductSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Complete the required product and SKU fields"), 400);
  try {
    return c.json(apiSuccess({ product: await saveProduct(parsed.data) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.put("/products/:id", adminRoute, async (c) => {
  const parsed = ProductSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Complete the required product and SKU fields"), 400);
  try {
    return c.json(apiSuccess({ product: await saveProduct({ ...parsed.data, id: c.req.param("id") }) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.post("/products/:id/images", adminRoute, async (c) => {
  const parsed = ProductImageSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "A valid uploaded image and alternative text are required"), 400);
  try {
    return c.json(apiSuccess({ product: await addProductImage(c.req.param("id"), parsed.data) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.delete("/products/:productId/images/:imageId", adminRoute, async (c) => {
  try {
    return c.json(apiSuccess({
      product: await deleteProductImage(c.req.param("productId"), c.req.param("imageId"))
    }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.put("/products/:productId/images/:imageId", adminRoute, async (c) => {
  const parsed = ProductImageUpdateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Complete the image display fields"), 400);
  try {
    return c.json(apiSuccess({
      product: await updateProductImage(c.req.param("productId"), c.req.param("imageId"), parsed.data)
    }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.get("/orders", adminRoute, async (c) => {
  try {
    return c.json(apiSuccess({ orders: await listOrders("", true) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.get("/orders/:id", adminRoute, async (c) => {
  try {
    return c.json(apiSuccess({ order: await getOrder("", c.req.param("id"), true) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.put("/orders/:id/status", adminRoute, async (c) => {
  const parsed = OrderStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Choose a valid order status"), 400);
  try {
    return c.json(apiSuccess({ order: await updateOrderStatus(c.req.param("id"), parsed.data.status) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.get("/discounts", adminRoute, async (c) => {
  try {
    return c.json(apiSuccess({ discounts: await listDiscounts() }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.post("/discounts", adminRoute, async (c) => {
  const parsed = DiscountSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Complete the required promotion fields"), 400);
  try {
    return c.json(apiSuccess({ discounts: await saveDiscount(parsed.data) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.put("/discounts/:id", adminRoute, async (c) => {
  const parsed = DiscountSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Complete the required promotion fields"), 400);
  try {
    return c.json(apiSuccess({ discounts: await saveDiscount({ ...parsed.data, id: c.req.param("id") }) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.get("/people", adminRoute, async (c) => {
  try {
    return c.json(apiSuccess(await adminPeopleAndMessages()), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.put("/inquiries/:id/status", adminRoute, async (c) => {
  const parsed = InquiryStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Choose a valid enquiry status"), 400);
  try {
    return c.json(apiSuccess({ inquiry: await updateInquiryStatus(c.req.param("id"), parsed.data.status) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.get("/settings", adminRoute, async (c) => {
  try {
    return c.json(apiSuccess({ settings: await getSettings() }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRouter.put("/settings", adminRoute, async (c) => {
  const parsed = SettingsSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Settings must contain text values"), 400);
  try {
    return c.json(apiSuccess({ settings: await updateSettings(parsed.data) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});
