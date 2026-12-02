import { Hono, type Context } from "hono";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@repo/shared/http";
import { DatabaseError } from "../_core/db";
import { protectedRoute } from "../_core/route-helpers";
import { addCartItem, checkoutCart, getCart, removeCartItem, updateCartItem } from "../services/stoneplatter";

export const cartRouter = new Hono();

const ItemSchema = z.object({
  variantId: z.string().trim().min(1),
  quantity: z.number().int().min(1).max(50)
});

const QuantitySchema = z.object({ quantity: z.number().int().min(0).max(50) });

const CheckoutSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().max(320),
  shippingAddress: z.object({
    line1: z.string().trim().min(3).max(200),
    line2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(120),
    region: z.string().trim().min(2).max(120),
    postalCode: z.string().trim().min(2).max(30),
    country: z.string().trim().min(2).max(120)
  }),
  customerNote: z.string().trim().max(1000).optional(),
  discountCode: z.string().trim().max(60).optional(),
  displayCurrency: z.string().trim().length(3)
});

function errorResponse(c: Context, error: unknown) {
  if (error instanceof DatabaseError) {
    return c.json(apiFailure(error.code, error.message), error.status as 400 | 404 | 409 | 500 | 502 | 503);
  }
  throw error;
}

const listHandler = async (c: Context) => {
  try {
    return c.json(apiSuccess({ cart: await getCart(c.var.currentUser.id) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
};

cartRouter.get("", protectedRoute, listHandler);
cartRouter.get("/", protectedRoute, listHandler);

cartRouter.post("/items", protectedRoute, async (c) => {
  const parsed = ItemSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Choose a product option and valid quantity"), 400);
  try {
    return c.json(apiSuccess({ cart: await addCartItem(c.var.currentUser.id, parsed.data.variantId, parsed.data.quantity) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

cartRouter.put("/items/:id", protectedRoute, async (c) => {
  const parsed = QuantitySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Quantity must be between 0 and 50"), 400);
  try {
    return c.json(apiSuccess({ cart: await updateCartItem(c.var.currentUser.id, c.req.param("id"), parsed.data.quantity) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

cartRouter.delete("/items/:id", protectedRoute, async (c) => {
  try {
    return c.json(apiSuccess({ cart: await removeCartItem(c.var.currentUser.id, c.req.param("id")) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

cartRouter.post("/checkout", protectedRoute, async (c) => {
  const parsed = CheckoutSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Complete the delivery and contact details"), 400);
  try {
    return c.json(apiSuccess({ order: await checkoutCart(c.var.currentUser.id, parsed.data) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});
