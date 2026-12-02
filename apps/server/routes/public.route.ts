import { Hono, type Context } from "hono";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@repo/shared/http";
import { DEFAULT_SHIPPING_NOTE, DEFAULT_SHIPPING_ZONES } from "@repo/shared/shipping";
import { DatabaseError } from "../_core/db";
import { createInquiry, getExchangeRate, getSettings, subscribeNewsletter } from "../services/stoneplatter";

export const isPublic = true;
export const publicRouter = new Hono();

const NewsletterSchema = z.object({
  email: z.string().trim().email().max(320),
  name: z.string().trim().max(120).optional(),
  consent: z.literal(true)
});

const InquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().max(40).optional(),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(10).max(4000)
});

function errorResponse(c: Context, error: unknown) {
  if (error instanceof DatabaseError) {
    return c.json(apiFailure(error.code, error.message), error.status as 400 | 404 | 409 | 500 | 502 | 503);
  }
  throw error;
}

publicRouter.get("/settings", async (c) => {
  try {
    const settings = await getSettings();
    const safeSettings = {
      brand_name: settings.brand_name ?? "Citrinemarbles",
      tagline: settings.tagline ?? "",
      currency: settings.currency ?? "USD",
      supported_currencies: settings.supported_currencies ?? "USD",
      hero_slider_interval_seconds: settings.hero_slider_interval_seconds ?? "5",
      contact_email: settings.contact_email ?? "",
      contact_phone: settings.contact_phone ?? "",
      address: settings.address ?? "",
      shipping_note: settings.shipping_note ?? "",
      shipping_estimates_enabled: settings.shipping_estimates_enabled ?? "true",
      shipping_ready_handling_days: settings.shipping_ready_handling_days ?? "3",
      shipping_buffer_days: settings.shipping_buffer_days ?? "2",
      shipping_estimate_note: settings.shipping_estimate_note ?? DEFAULT_SHIPPING_NOTE,
      shipping_zones_json: settings.shipping_zones_json ?? JSON.stringify(DEFAULT_SHIPPING_ZONES),
      seo_title: settings.seo_title ?? "",
      seo_description: settings.seo_description ?? "",
      analytics_enabled: settings.analytics_enabled ?? "true",
      analytics_consent_title: settings.analytics_consent_title ?? "Your privacy choices",
      analytics_consent_body: settings.analytics_consent_body ?? "With your permission, Citrinemarbles uses first-party analytics to understand visits, popular pages and shopping steps. We do not store your raw IP address or send form content into analytics.",
      analytics_retention_months: settings.analytics_retention_months ?? "13",
      privacy_content: settings.privacy_content ?? "",
      terms_content: settings.terms_content ?? "",
      shipping_returns_content: settings.shipping_returns_content ?? ""
    };
    return c.json(apiSuccess({ settings: safeSettings }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

publicRouter.get("/rates", async (c) => {
  const base = c.req.query("base") ?? "USD";
  const quote = c.req.query("quote") ?? base;
  try {
    return c.json(apiSuccess({ rate: await getExchangeRate(base, quote) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

publicRouter.post("/newsletter", async (c) => {
  const parsed = NewsletterSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "A valid email and consent are required"), 400);
  try {
    return c.json(apiSuccess(await subscribeNewsletter(parsed.data)), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});

publicRouter.post("/inquiries", async (c) => {
  const parsed = InquirySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Please complete all required enquiry fields"), 400);
  try {
    return c.json(apiSuccess({ inquiry: await createInquiry(parsed.data) }), 200);
  } catch (error) {
    return errorResponse(c, error);
  }
});
