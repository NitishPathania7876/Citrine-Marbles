import { Hono, type Context } from "hono";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@repo/shared/http";
import { DatabaseError } from "../_core/db";
import { adminRoute, publicRoute } from "../_core/route-helpers";
import { getSettings } from "../services/stoneplatter";
import { getAnalyticsDashboard, recordAnalyticsEvent } from "../services/analytics";

const IdentifierSchema = z.string().trim().min(8).max(160).regex(/^[a-zA-Z0-9:_-]+$/);
const OptionalIdentifierSchema = z.string().trim().max(120).regex(/^[a-zA-Z0-9:_.-]*$/).optional();
const AnalyticsEventSchema = z.object({
  eventId: IdentifierSchema,
  visitorId: IdentifierSchema,
  sessionId: IdentifierSchema,
  eventName: z.enum(["page_view", "product_view", "add_to_cart", "checkout_started", "order_submitted", "heartbeat"]),
  path: z.string().trim().min(1).max(600),
  pageTitle: z.string().trim().max(200).optional(),
  deviceType: z.enum(["desktop", "mobile", "tablet", "other"]),
  referrerHost: z.string().trim().max(255).optional(),
  campaignSource: z.string().trim().max(100).optional(),
  campaignMedium: z.string().trim().max(100).optional(),
  campaignName: z.string().trim().max(160).optional(),
  productId: OptionalIdentifierSchema,
  variantId: OptionalIdentifierSchema,
  sku: z.string().trim().max(100).regex(/^[a-zA-Z0-9:_.\-/ ]*$/).optional(),
  orderId: OptionalIdentifierSchema,
  consentVersion: z.literal("1")
}).strict();

const DashboardQuerySchema = z.object({
  days: z.enum(["7", "30", "90", "365"]).default("30")
});

export const analyticsRouter = new Hono();

function locationHeader(c: Context, names: string[]) {
  for (const name of names) {
    const value = c.req.header(name)?.trim();
    if (value) return value.slice(0, 120);
  }
  return "Unknown";
}

function errorResponse(c: Context, error: unknown) {
  if (error instanceof DatabaseError) {
    return c.json(apiFailure(error.code, error.message), error.status as 400 | 403 | 404 | 409 | 500 | 502 | 503);
  }
  throw error;
}

analyticsRouter.post("/events", publicRoute, async (c) => {
  const parsed = AnalyticsEventSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Invalid analytics event"), 400);
  try {
    const settings = await getSettings();
    if (settings.analytics_enabled === "false") {
      return c.json(apiSuccess({ accepted: false, reason: "disabled" }), 200);
    }
    const result = await recordAnalyticsEvent(parsed.data, {
      country: locationHeader(c, ["x-skywork-country", "x-vercel-ip-country", "cf-ipcountry", "x-country-code"]),
      region: locationHeader(c, ["x-skywork-region", "x-vercel-ip-country-region", "x-country-region", "x-region"])
    });
    return c.json(apiSuccess(result), 202);
  } catch (error) {
    return errorResponse(c, error);
  }
});

analyticsRouter.get("/dashboard", adminRoute, async (c) => {
  const parsed = DashboardQuerySchema.safeParse({ days: c.req.query("days") || "30" });
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Choose a supported reporting period"), 400);
  try {
    const days = Number(parsed.data.days) as 7 | 30 | 90 | 365;
    return c.json(apiSuccess({ dashboard: await getAnalyticsDashboard(days) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});
