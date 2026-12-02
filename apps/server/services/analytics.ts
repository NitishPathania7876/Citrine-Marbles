import { lt, sql } from "drizzle-orm";
import { executeSql, getDb } from "../_core/db";
import {
  analyticsDailyTotals,
  analyticsEvents,
  analyticsSessions,
  analyticsVisitors
} from "../db/schema";

export const ANALYTICS_RETENTION_MONTHS = 13;
export const ANALYTICS_LIVE_WINDOW_MINUTES = 5;

export type AnalyticsEventName =
  | "page_view"
  | "product_view"
  | "add_to_cart"
  | "checkout_started"
  | "order_submitted";

export type AnalyticsEventInput = {
  eventId: string;
  visitorId: string;
  sessionId: string;
  eventName: AnalyticsEventName | "heartbeat";
  path: string;
  pageTitle?: string;
  deviceType: "desktop" | "mobile" | "tablet" | "other";
  referrerHost?: string;
  campaignSource?: string;
  campaignMedium?: string;
  campaignName?: string;
  productId?: string;
  variantId?: string;
  sku?: string;
  orderId?: string;
  consentVersion: "1";
};

export type AnalyticsLocation = {
  country: string;
  region: string;
};

type DbRow = Record<string, unknown>;

let lastCleanupAt = 0;

function rowString(row: DbRow | undefined, key: string) {
  const value = row?.[key];
  return value === null || value === undefined ? "" : String(value);
}

function rowNumber(row: DbRow | undefined, key: string) {
  const value = Number(row?.[key] ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function compactText(value: string | undefined, limit: number) {
  return (value || "").trim().replace(/\s+/g, " ").slice(0, limit);
}

export function sanitiseAnalyticsPath(value: string) {
  const raw = compactText(value, 600);
  if (!raw.startsWith("/")) return "/";
  try {
    const pathname = new URL(raw, "https://citrinemarbles.invalid").pathname.slice(0, 400) || "/";
    return pathname === "/admin" || pathname.startsWith("/admin/") ? null : pathname;
  } catch {
    return "/";
  }
}

export function analyticsRetentionCutoff(now = new Date()) {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - ANALYTICS_RETENTION_MONTHS);
  return cutoff.toISOString();
}

function normaliseLocation(value: string, fallback = "Unknown") {
  const cleaned = compactText(value, 120);
  return cleaned || fallback;
}

function dailyTotalId(values: {
  day: string;
  eventName: string;
  path: string;
  country: string;
  region: string;
  deviceType: string;
  referrerHost: string;
  campaignSource: string;
  campaignMedium: string;
  campaignName: string;
  productId: string;
  variantId: string;
  sku: string;
}) {
  return JSON.stringify([
    values.day,
    values.eventName,
    values.path,
    values.country,
    values.region,
    values.deviceType,
    values.referrerHost,
    values.campaignSource,
    values.campaignMedium,
    values.campaignName,
    values.productId,
    values.variantId,
    values.sku
  ]);
}

async function cleanupExpiredAnalytics(now: Date) {
  if (now.getTime() - lastCleanupAt < 6 * 60 * 60 * 1000) return;
  lastCleanupAt = now.getTime();
  const cutoff = analyticsRetentionCutoff(now);
  const db = getDb();
  await db.delete(analyticsEvents).where(lt(analyticsEvents.occurredAt, cutoff)).limit(500);
  await db.delete(analyticsSessions).where(lt(analyticsSessions.lastSeenAt, cutoff)).limit(250);
  await db.delete(analyticsVisitors).where(lt(analyticsVisitors.lastSeenAt, cutoff)).limit(250);
}

export async function recordAnalyticsEvent(input: AnalyticsEventInput, location: AnalyticsLocation) {
  const path = sanitiseAnalyticsPath(input.path);
  if (!path) return { accepted: false, reason: "admin_path" as const };

  const now = new Date();
  const occurredAt = now.toISOString();
  const country = normaliseLocation(location.country);
  const region = normaliseLocation(location.region);
  const deviceType = input.deviceType;
  const referrerHost = compactText(input.referrerHost, 255);
  const campaignSource = compactText(input.campaignSource, 100);
  const campaignMedium = compactText(input.campaignMedium, 100);
  const campaignName = compactText(input.campaignName, 160);
  const pageTitle = compactText(input.pageTitle, 200);
  const productId = compactText(input.productId, 120);
  const variantId = compactText(input.variantId, 120);
  const sku = compactText(input.sku, 100);
  const orderId = compactText(input.orderId, 120);
  const db = getDb();

  const result = await db.transaction(async (tx) => {
    await tx
      .insert(analyticsVisitors)
      .values({
        id: input.visitorId,
        firstSeenAt: occurredAt,
        lastSeenAt: occurredAt,
        firstCountry: country,
        firstRegion: region,
        lastCountry: country,
        lastRegion: region,
        firstDevice: deviceType,
        lastDevice: deviceType,
        createdAt: occurredAt
      })
      .onConflictDoUpdate({
        target: analyticsVisitors.id,
        set: {
          lastSeenAt: occurredAt,
          lastCountry: country,
          lastRegion: region,
          lastDevice: deviceType
        }
      });

    await tx
      .insert(analyticsSessions)
      .values({
        id: input.sessionId,
        visitorId: input.visitorId,
        startedAt: occurredAt,
        lastSeenAt: occurredAt,
        entryPath: path,
        exitPath: path,
        country,
        region,
        deviceType,
        referrerHost,
        campaignSource,
        campaignMedium,
        campaignName,
        pageViewCount: 0,
        consentVersion: input.consentVersion
      })
      .onConflictDoUpdate({
        target: analyticsSessions.id,
        set: {
          lastSeenAt: occurredAt,
          exitPath: path,
          country,
          region,
          deviceType
        }
      });

    if (input.eventName === "heartbeat") {
      return { accepted: true, duplicate: false, heartbeat: true };
    }

    const inserted = await tx
      .insert(analyticsEvents)
      .values({
        id: input.eventId,
        visitorId: input.visitorId,
        sessionId: input.sessionId,
        eventName: input.eventName,
        occurredAt,
        path,
        pageTitle,
        country,
        region,
        deviceType,
        referrerHost,
        campaignSource,
        campaignMedium,
        campaignName,
        productId,
        variantId,
        sku,
        orderId,
        createdAt: occurredAt
      })
      .onConflictDoNothing()
      .returning({ id: analyticsEvents.id });

    if (!inserted.length) return { accepted: true, duplicate: true, heartbeat: false };

    if (input.eventName === "page_view") {
      await tx
        .update(analyticsSessions)
        .set({ pageViewCount: sql`${analyticsSessions.pageViewCount} + 1` })
        .where(sql`${analyticsSessions.id} = ${input.sessionId}`);
    }

    const daily = {
      day: occurredAt.slice(0, 10),
      eventName: input.eventName,
      path,
      country,
      region,
      deviceType,
      referrerHost,
      campaignSource,
      campaignMedium,
      campaignName,
      productId,
      variantId,
      sku
    };
    await tx
      .insert(analyticsDailyTotals)
      .values({
        id: dailyTotalId(daily),
        ...daily,
        eventCount: 1,
        updatedAt: occurredAt
      })
      .onConflictDoUpdate({
        target: analyticsDailyTotals.id,
        set: {
          eventCount: sql`${analyticsDailyTotals.eventCount} + 1`,
          updatedAt: occurredAt
        }
      });
    return { accepted: true, duplicate: false, heartbeat: false };
  });

  await cleanupExpiredAnalytics(now).catch(() => undefined);
  return result;
}

function percentage(numerator: number, denominator: number) {
  return denominator > 0 ? Math.round((numerator / denominator) * 1000) / 10 : 0;
}

export type FunnelCounts = {
  productView: number;
  addToCart: number;
  checkoutStarted: number;
  orderSubmitted: number;
};

export function buildFunnel(counts: FunnelCounts) {
  return [
    { id: "product_view", label: "Product viewed", sessions: counts.productView, rateFromPrevious: 100 },
    { id: "add_to_cart", label: "Added to cart", sessions: counts.addToCart, rateFromPrevious: percentage(counts.addToCart, counts.productView) },
    { id: "checkout_started", label: "Checkout started", sessions: counts.checkoutStarted, rateFromPrevious: percentage(counts.checkoutStarted, counts.addToCart) },
    { id: "order_submitted", label: "Order submitted", sessions: counts.orderSubmitted, rateFromPrevious: percentage(counts.orderSubmitted, counts.checkoutStarted) }
  ];
}

export function buildConversionInsights(input: {
  funnel: ReturnType<typeof buildFunnel>;
  topExitPath: string;
  topExitSessions: number;
  deviceRows: Array<{ device: string; sessions: number; orders: number }>;
  totalSessions: number;
}) {
  const insights: Array<{ tone: "attention" | "positive" | "neutral"; title: string; detail: string }> = [];
  const transitions = input.funnel.slice(1).map((stage, index) => ({
    from: input.funnel[index],
    to: stage,
    drop: Math.max(0, input.funnel[index].sessions - stage.sessions),
    retained: stage.rateFromPrevious
  }));
  const largest = transitions.sort((a, b) => b.drop - a.drop)[0];
  if (largest && largest.from.sessions > 0) {
    insights.push({
      tone: largest.retained >= 60 ? "positive" : "attention",
      title: `Largest observed drop: ${largest.from.label} → ${largest.to.label}`,
      detail: `${largest.drop} sessions did not continue to the next measured step (${largest.retained}% continued). This is a correlation in the selected period, not proof of cause.`
    });
  }
  if (input.topExitPath) {
    insights.push({
      tone: "neutral",
      title: "Most common final page",
      detail: `${input.topExitPath} was the last measured page for ${input.topExitSessions} sessions. Review its message, product availability and next action before drawing conclusions.`
    });
  }
  const eligibleDevices = input.deviceRows.filter((row) => row.sessions >= 5);
  if (eligibleDevices.length >= 2) {
    const ranked = eligibleDevices
      .map((row) => ({ ...row, rate: percentage(row.orders, row.sessions) }))
      .sort((a, b) => b.rate - a.rate);
    const best = ranked[0];
    const weakest = ranked[ranked.length - 1];
    if (best.rate - weakest.rate >= 3) {
      insights.push({
        tone: "attention",
        title: "Device conversion difference",
        detail: `${best.device} sessions converted at ${best.rate}% versus ${weakest.rate}% on ${weakest.device}. Check layout, speed and checkout usability on the lower-performing device; this difference does not establish causation.`
      });
    }
  }
  if (!input.totalSessions) {
    insights.push({
      tone: "neutral",
      title: "Visitor analytics starts with this release",
      detail: "Order history is available now. Traffic, location and funnel insights will appear after visitors consent to analytics."
    });
  }
  return insights.slice(0, 4);
}

function listRows(result: { rows: unknown[] }, map: (row: DbRow) => Record<string, string | number>) {
  return result.rows.map((row) => map(row as DbRow));
}

export async function getAnalyticsDashboard(days: 7 | 30 | 90 | 365) {
  const generatedAt = new Date();
  const start = new Date(generatedAt);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  start.setUTCHours(0, 0, 0, 0);
  const startIso = start.toISOString();
  const liveStart = new Date(generatedAt.getTime() - ANALYTICS_LIVE_WINDOW_MINUTES * 60 * 1000).toISOString();

  const [
    trafficResult,
    visitorResult,
    sessionQualityResult,
    pagesResult,
    entriesResult,
    exitsResult,
    geoResult,
    referrerResult,
    campaignResult,
    deviceResult,
    funnelResult,
    deviceFunnelResult,
    liveSummaryResult,
    livePagesResult,
    liveGeoResult,
    orderStatusResult,
    orderValueResult,
    bestSellersResult,
    trafficTrendResult,
    orderTrendResult
  ] = await Promise.all([
    executeSql(
      `SELECT COUNT(*) AS pageViews, COUNT(DISTINCT visitor_id) AS uniqueVisitors,
        COUNT(DISTINCT session_id) AS sessions
       FROM analytics_events WHERE occurred_at >= ? AND event_name = 'page_view'`,
      [startIso]
    ),
    executeSql(
      `SELECT COUNT(DISTINCT e.visitor_id) AS visitors,
        COUNT(DISTINCT CASE WHEN v.first_seen_at >= ? THEN e.visitor_id END) AS newVisitors,
        COUNT(DISTINCT CASE WHEN v.first_seen_at < ? THEN e.visitor_id END) AS returningVisitors
       FROM analytics_events e
       JOIN analytics_visitors v ON v.id = e.visitor_id
       WHERE e.occurred_at >= ?`,
      [startIso, startIso, startIso]
    ),
    executeSql(
      `SELECT COUNT(*) AS sessions,
        SUM(CASE WHEN page_view_count <= 1 THEN 1 ELSE 0 END) AS singlePageSessions,
        AVG(MAX(0, (julianday(last_seen_at) - julianday(started_at)) * 86400)) AS averageDurationSeconds
       FROM analytics_sessions WHERE started_at >= ?`,
      [startIso]
    ),
    executeSql(
      `SELECT path, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS visitors
       FROM analytics_events WHERE occurred_at >= ? AND event_name = 'page_view'
       GROUP BY path ORDER BY views DESC LIMIT 10`,
      [startIso]
    ),
    executeSql(
      `SELECT entry_path AS path, COUNT(*) AS sessions
       FROM analytics_sessions WHERE started_at >= ?
       GROUP BY entry_path ORDER BY sessions DESC LIMIT 8`,
      [startIso]
    ),
    executeSql(
      `SELECT exit_path AS path, COUNT(*) AS sessions
       FROM analytics_sessions WHERE started_at >= ?
       GROUP BY exit_path ORDER BY sessions DESC LIMIT 8`,
      [startIso]
    ),
    executeSql(
      `SELECT country, region, COUNT(*) AS sessions
       FROM analytics_sessions WHERE started_at >= ?
       GROUP BY country, region ORDER BY sessions DESC LIMIT 12`,
      [startIso]
    ),
    executeSql(
      `SELECT CASE WHEN referrer_host = '' THEN 'Direct' ELSE referrer_host END AS source,
        COUNT(*) AS sessions
       FROM analytics_sessions WHERE started_at >= ?
       GROUP BY source ORDER BY sessions DESC LIMIT 10`,
      [startIso]
    ),
    executeSql(
      `SELECT CASE WHEN campaign_source = '' THEN 'Unattributed' ELSE campaign_source END AS source,
        campaign_medium AS medium, campaign_name AS name, COUNT(*) AS sessions
       FROM analytics_sessions WHERE started_at >= ?
       GROUP BY source, campaign_medium, campaign_name ORDER BY sessions DESC LIMIT 10`,
      [startIso]
    ),
    executeSql(
      `SELECT device_type AS device, COUNT(*) AS sessions
       FROM analytics_sessions WHERE started_at >= ?
       GROUP BY device_type ORDER BY sessions DESC`,
      [startIso]
    ),
    executeSql(
      `SELECT event_name AS eventName, COUNT(DISTINCT session_id) AS sessions
       FROM analytics_events WHERE occurred_at >= ?
       AND event_name IN ('product_view', 'add_to_cart', 'checkout_started', 'order_submitted')
       GROUP BY event_name`,
      [startIso]
    ),
    executeSql(
      `SELECT s.device_type AS device, COUNT(DISTINCT s.id) AS sessions,
        COUNT(DISTINCT CASE WHEN e.event_name = 'order_submitted' THEN s.id END) AS orders
       FROM analytics_sessions s
       LEFT JOIN analytics_events e ON e.session_id = s.id AND e.occurred_at >= ?
       WHERE s.started_at >= ?
       GROUP BY s.device_type`,
      [startIso, startIso]
    ),
    executeSql(
      `SELECT COUNT(DISTINCT visitor_id) AS activeVisitors, COUNT(DISTINCT country || '|' || region) AS activeLocations
       FROM analytics_sessions WHERE last_seen_at >= ?`,
      [liveStart]
    ),
    executeSql(
      `SELECT exit_path AS path, COUNT(DISTINCT visitor_id) AS visitors
       FROM analytics_sessions WHERE last_seen_at >= ?
       GROUP BY exit_path ORDER BY visitors DESC LIMIT 8`,
      [liveStart]
    ),
    executeSql(
      `SELECT country, region, COUNT(DISTINCT visitor_id) AS visitors
       FROM analytics_sessions WHERE last_seen_at >= ?
       GROUP BY country, region ORDER BY visitors DESC LIMIT 8`,
      [liveStart]
    ),
    executeSql(
      `SELECT status, COUNT(*) AS orders FROM orders
       WHERE created_at >= ? GROUP BY status`,
      [startIso]
    ),
    executeSql(
      `SELECT
        SUM(CASE WHEN status != 'cancelled' THEN 1 ELSE 0 END) AS submittedOrders,
        SUM(CASE WHEN status IN ('confirmed', 'processing', 'shipped', 'completed') THEN 1 ELSE 0 END) AS confirmedOrders,
        SUM(CASE WHEN status != 'cancelled' THEN base_subtotal_cents ELSE 0 END) AS submittedValueBaseCents,
        SUM(CASE WHEN status IN ('confirmed', 'processing', 'shipped', 'completed') THEN base_subtotal_cents ELSE 0 END) AS confirmedValueBaseCents,
        AVG(CASE WHEN status != 'cancelled' THEN base_subtotal_cents END) AS averageOrderValueBaseCents
       FROM orders WHERE created_at >= ?`,
      [startIso]
    ),
    executeSql(
      `SELECT oi.product_id AS productId, oi.product_name AS productName,
        oi.variant_id AS variantId, oi.variant_name AS variantName, oi.sku,
        SUM(oi.quantity) AS units,
        SUM(oi.base_unit_price_cents * oi.quantity) AS baseValueCents
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.created_at >= ? AND o.status != 'cancelled'
       GROUP BY oi.product_id, oi.product_name, oi.variant_id, oi.variant_name, oi.sku
       ORDER BY units DESC, baseValueCents DESC LIMIT 10`,
      [startIso]
    ),
    executeSql(
      `SELECT date(occurred_at) AS day, COUNT(*) AS pageViews,
        COUNT(DISTINCT visitor_id) AS visitors
       FROM analytics_events WHERE occurred_at >= ? AND event_name = 'page_view'
       GROUP BY date(occurred_at) ORDER BY day`,
      [startIso]
    ),
    executeSql(
      `SELECT date(created_at) AS day, COUNT(*) AS orders,
        SUM(CASE WHEN status != 'cancelled' THEN base_subtotal_cents ELSE 0 END) AS baseValueCents
       FROM orders WHERE created_at >= ?
       GROUP BY date(created_at) ORDER BY day`,
      [startIso]
    )
  ]);

  const trafficRow = trafficResult.rows[0] as DbRow | undefined;
  const visitorRow = visitorResult.rows[0] as DbRow | undefined;
  const qualityRow = sessionQualityResult.rows[0] as DbRow | undefined;
  const totalSessions = rowNumber(trafficRow, "sessions");
  const qualitySessions = rowNumber(qualityRow, "sessions");
  const funnelMap = new Map(
    funnelResult.rows.map((row) => {
      const item = row as DbRow;
      return [rowString(item, "eventName"), rowNumber(item, "sessions")];
    })
  );
  const funnel = buildFunnel({
    productView: funnelMap.get("product_view") ?? 0,
    addToCart: funnelMap.get("add_to_cart") ?? 0,
    checkoutStarted: funnelMap.get("checkout_started") ?? 0,
    orderSubmitted: funnelMap.get("order_submitted") ?? 0
  });
  const orderStatuses = Object.fromEntries(
    ["pending_payment", "confirmed", "processing", "shipped", "completed", "cancelled"].map((status) => [status, 0])
  ) as Record<string, number>;
  for (const row of orderStatusResult.rows) {
    const item = row as DbRow;
    orderStatuses[rowString(item, "status")] = rowNumber(item, "orders");
  }
  const orderValue = orderValueResult.rows[0] as DbRow | undefined;
  const liveSummary = liveSummaryResult.rows[0] as DbRow | undefined;
  const exits = listRows(exitsResult, (row) => ({
    path: rowString(row, "path"),
    sessions: rowNumber(row, "sessions")
  }));
  const deviceFunnel = listRows(deviceFunnelResult, (row) => ({
    device: rowString(row, "device") || "other",
    sessions: rowNumber(row, "sessions"),
    orders: rowNumber(row, "orders")
  })) as Array<{ device: string; sessions: number; orders: number }>;

  const trafficTrend = new Map(
    trafficTrendResult.rows.map((row) => {
      const item = row as DbRow;
      return [rowString(item, "day"), { pageViews: rowNumber(item, "pageViews"), visitors: rowNumber(item, "visitors") }];
    })
  );
  const orderTrend = new Map(
    orderTrendResult.rows.map((row) => {
      const item = row as DbRow;
      return [rowString(item, "day"), { orders: rowNumber(item, "orders"), baseValueCents: rowNumber(item, "baseValueCents") }];
    })
  );
  const trend = Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const day = date.toISOString().slice(0, 10);
    return {
      day,
      pageViews: trafficTrend.get(day)?.pageViews ?? 0,
      visitors: trafficTrend.get(day)?.visitors ?? 0,
      orders: orderTrend.get(day)?.orders ?? 0,
      baseValueCents: orderTrend.get(day)?.baseValueCents ?? 0
    };
  });

  return {
    generatedAt: generatedAt.toISOString(),
    range: { days, start: startIso, end: generatedAt.toISOString() },
    retentionMonths: ANALYTICS_RETENTION_MONTHS,
    liveWindowMinutes: ANALYTICS_LIVE_WINDOW_MINUTES,
    traffic: {
      pageViews: rowNumber(trafficRow, "pageViews"),
      uniqueVisitors: rowNumber(visitorRow, "visitors"),
      newVisitors: rowNumber(visitorRow, "newVisitors"),
      returningVisitors: rowNumber(visitorRow, "returningVisitors"),
      sessions: totalSessions,
      bounceRate: percentage(rowNumber(qualityRow, "singlePageSessions"), qualitySessions),
      averageDurationSeconds: Math.round(rowNumber(qualityRow, "averageDurationSeconds"))
    },
    live: {
      activeVisitors: rowNumber(liveSummary, "activeVisitors"),
      activeLocations: rowNumber(liveSummary, "activeLocations"),
      pages: listRows(livePagesResult, (row) => ({
        path: rowString(row, "path"),
        visitors: rowNumber(row, "visitors")
      })),
      locations: listRows(liveGeoResult, (row) => ({
        country: rowString(row, "country") || "Unknown",
        region: rowString(row, "region") || "Unknown",
        visitors: rowNumber(row, "visitors")
      }))
    },
    pages: listRows(pagesResult, (row) => ({
      path: rowString(row, "path"),
      views: rowNumber(row, "views"),
      visitors: rowNumber(row, "visitors")
    })),
    entries: listRows(entriesResult, (row) => ({
      path: rowString(row, "path"),
      sessions: rowNumber(row, "sessions")
    })),
    exits,
    geography: listRows(geoResult, (row) => ({
      country: rowString(row, "country") || "Unknown",
      region: rowString(row, "region") || "Unknown",
      sessions: rowNumber(row, "sessions")
    })),
    referrers: listRows(referrerResult, (row) => ({
      source: rowString(row, "source"),
      sessions: rowNumber(row, "sessions")
    })),
    campaigns: listRows(campaignResult, (row) => ({
      source: rowString(row, "source"),
      medium: rowString(row, "medium"),
      name: rowString(row, "name"),
      sessions: rowNumber(row, "sessions")
    })),
    devices: listRows(deviceResult, (row) => ({
      device: rowString(row, "device") || "other",
      sessions: rowNumber(row, "sessions")
    })),
    funnel,
    commerce: {
      ordersReceived: Object.values(orderStatuses).reduce((sum, value) => sum + value, 0),
      ongoingOrders: orderStatuses.pending_payment + orderStatuses.confirmed + orderStatuses.processing + orderStatuses.shipped,
      statuses: orderStatuses,
      submittedOrders: rowNumber(orderValue, "submittedOrders"),
      confirmedOrders: rowNumber(orderValue, "confirmedOrders"),
      submittedValueBaseCents: rowNumber(orderValue, "submittedValueBaseCents"),
      confirmedValueBaseCents: rowNumber(orderValue, "confirmedValueBaseCents"),
      averageOrderValueBaseCents: Math.round(rowNumber(orderValue, "averageOrderValueBaseCents"))
    },
    bestSellers: listRows(bestSellersResult, (row) => ({
      productId: rowString(row, "productId"),
      productName: rowString(row, "productName"),
      variantId: rowString(row, "variantId"),
      variantName: rowString(row, "variantName"),
      sku: rowString(row, "sku"),
      units: rowNumber(row, "units"),
      baseValueCents: rowNumber(row, "baseValueCents")
    })),
    trend,
    insights: buildConversionInsights({
      funnel,
      topExitPath: String(exits[0]?.path || ""),
      topExitSessions: Number(exits[0]?.sessions || 0),
      deviceRows: deviceFunnel,
      totalSessions
    })
  };
}
