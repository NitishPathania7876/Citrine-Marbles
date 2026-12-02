import { Hono, type Context } from "hono";
import { apiFailure, apiSuccess } from "@repo/shared/http";
import { DatabaseError } from "../_core/db";
import { listCategories, listProducts, getProduct } from "../services/stoneplatter";

export const isPublic = true;
export const catalogRouter = new Hono();

function errorResponse(c: Context, error: unknown) {
  if (error instanceof DatabaseError) {
    return c.json(apiFailure(error.code, error.message), error.status as 400 | 404 | 409 | 500 | 502 | 503);
  }
  throw error;
}

const catalogHandler = async (c: Context) => {
  try {
    const category = c.req.query("category")?.trim();
    const search = c.req.query("search")?.trim();
    const featured = c.req.query("featured") === "true";
    const [availableCategories, availableProducts] = await Promise.all([
      listCategories(),
      listProducts({ categorySlug: category, search, featured })
    ]);
    return c.json(apiSuccess({ categories: availableCategories, products: availableProducts }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
};

catalogRouter.get("", catalogHandler);
catalogRouter.get("/", catalogHandler);

catalogRouter.get("/products/:slug", async (c) => {
  try {
    return c.json(apiSuccess({ product: await getProduct(c.req.param("slug")) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});
