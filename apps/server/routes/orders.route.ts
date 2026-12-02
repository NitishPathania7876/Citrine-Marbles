import { Hono, type Context } from "hono";
import { apiFailure, apiSuccess } from "@repo/shared/http";
import { DatabaseError } from "../_core/db";
import { protectedRoute } from "../_core/route-helpers";
import { getOrder, listOrders } from "../services/stoneplatter";

export const ordersRouter = new Hono();

function errorResponse(c: Context, error: unknown) {
  if (error instanceof DatabaseError) {
    return c.json(apiFailure(error.code, error.message), error.status as 400 | 404 | 409 | 500 | 502 | 503);
  }
  throw error;
}

const listHandler = async (c: Context) => {
  try {
    return c.json(apiSuccess({ orders: await listOrders(c.var.currentUser.id) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
};

ordersRouter.get("", protectedRoute, listHandler);
ordersRouter.get("/", protectedRoute, listHandler);

ordersRouter.get("/:id", protectedRoute, async (c) => {
  try {
    return c.json(apiSuccess({ order: await getOrder(c.var.currentUser.id, c.req.param("id"), false) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});
