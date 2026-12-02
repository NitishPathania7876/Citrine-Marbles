import { apiFetch } from "@/lib/api";
import type { StoreSettings } from "@/lib/storefront";

export type AnalyticsConsent = "accepted" | "declined" | null;
export type AnalyticsEventName =
  | "page_view"
  | "product_view"
  | "add_to_cart"
  | "checkout_started"
  | "order_submitted"
  | "heartbeat";

export type AnalyticsEventDetails = {
  path?: string;
  pageTitle?: string;
  productId?: string;
  variantId?: string;
  sku?: string;
  orderId?: string;
};

export const ANALYTICS_CONSENT_KEY = "stoneplatter-analytics-consent-v1";
const ANALYTICS_VISITOR_KEY = "stoneplatter-analytics-visitor-v1";
const ANALYTICS_SESSION_KEY = "stoneplatter-analytics-session-v1";
const ANALYTICS_SESSION_ACTIVITY_KEY = "stoneplatter-analytics-session-activity-v1";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

export function shouldTrackAnalytics(settings: StoreSettings, consent: AnalyticsConsent) {
  return settings.analytics_enabled !== "false" && consent === "accepted";
}

function safeStorage(kind: "local" | "session") {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function analyticsId(prefix: string) {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${random}`;
}

function getOrCreateIdentity() {
  const local = safeStorage("local");
  const session = safeStorage("session");
  let visitorId = local?.getItem(ANALYTICS_VISITOR_KEY) || "";
  if (!visitorId) {
    visitorId = analyticsId("visitor");
    local?.setItem(ANALYTICS_VISITOR_KEY, visitorId);
  }

  const lastActivity = Number(session?.getItem(ANALYTICS_SESSION_ACTIVITY_KEY) || 0);
  let sessionId = session?.getItem(ANALYTICS_SESSION_KEY) || "";
  if (!sessionId || !lastActivity || Date.now() - lastActivity > SESSION_TIMEOUT_MS) {
    sessionId = analyticsId("session");
    session?.setItem(ANALYTICS_SESSION_KEY, sessionId);
  }
  session?.setItem(ANALYTICS_SESSION_ACTIVITY_KEY, String(Date.now()));
  return { visitorId, sessionId };
}

function deviceType(): "desktop" | "mobile" | "tablet" | "other" {
  const width = window.innerWidth;
  if (width <= 720) return "mobile";
  if (width <= 1100) return "tablet";
  return "desktop";
}

function referrerHost() {
  if (!document.referrer) return "";
  try {
    const host = new URL(document.referrer).hostname;
    return host === window.location.hostname ? "" : host.slice(0, 255);
  } catch {
    return "";
  }
}

function campaign() {
  const query = new URLSearchParams(window.location.search);
  return {
    campaignSource: (query.get("utm_source") || "").slice(0, 100),
    campaignMedium: (query.get("utm_medium") || "").slice(0, 100),
    campaignName: (query.get("utm_campaign") || "").slice(0, 160)
  };
}

export function clearAnalyticsIdentity() {
  safeStorage("local")?.removeItem(ANALYTICS_VISITOR_KEY);
  safeStorage("session")?.removeItem(ANALYTICS_SESSION_KEY);
  safeStorage("session")?.removeItem(ANALYTICS_SESSION_ACTIVITY_KEY);
}

export function readAnalyticsConsent(): AnalyticsConsent {
  const value = safeStorage("local")?.getItem(ANALYTICS_CONSENT_KEY);
  return value === "accepted" || value === "declined" ? value : null;
}

export function saveAnalyticsConsent(value: Exclude<AnalyticsConsent, null>) {
  safeStorage("local")?.setItem(ANALYTICS_CONSENT_KEY, value);
  if (value === "declined") clearAnalyticsIdentity();
}

export async function sendAnalyticsEvent(eventName: AnalyticsEventName, details: AnalyticsEventDetails = {}) {
  const { visitorId, sessionId } = getOrCreateIdentity();
  const path = details.path || `${window.location.pathname}${window.location.search}`;
  const payload = {
    eventId: analyticsId("event"),
    visitorId,
    sessionId,
    eventName,
    path,
    pageTitle: details.pageTitle || document.title,
    deviceType: deviceType(),
    referrerHost: referrerHost(),
    ...campaign(),
    productId: details.productId,
    variantId: details.variantId,
    sku: details.sku,
    orderId: details.orderId,
    consentVersion: "1" as const
  };
  const response = await apiFetch("/analytics/events", {
    method: "POST",
    auth: false,
    silent: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true
  });
  if (!response.ok) throw new Error("Analytics event was not accepted");
}

export async function getAnalyticsDashboard<T>(days: 7 | 30 | 90 | 365): Promise<T> {
  const response = await apiFetch(`/analytics/dashboard?days=${days}`, { silent: true });
  const payload = await response.json().catch(() => null) as
    | { ok: true; data: { dashboard: unknown } }
    | { ok: false; error?: { message?: string } }
    | null;
  if (!response.ok || !payload?.ok) {
    throw new Error(payload && !payload.ok ? payload.error?.message || "Analytics could not be loaded" : "Analytics could not be loaded");
  }
  return payload.data.dashboard as T;
}
