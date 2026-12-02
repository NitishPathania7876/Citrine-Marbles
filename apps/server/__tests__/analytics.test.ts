import { describe, expect, it } from "vitest";
import {
  ANALYTICS_RETENTION_MONTHS,
  analyticsRetentionCutoff,
  buildConversionInsights,
  buildFunnel,
  sanitiseAnalyticsPath
} from "../services/analytics";

describe("analytics privacy and reporting helpers", () => {
  it("excludes administrator paths and removes query strings from report paths", () => {
    expect(sanitiseAnalyticsPath("/admin")).toBeNull();
    expect(sanitiseAnalyticsPath("/admin/orders?status=new")).toBeNull();
    expect(sanitiseAnalyticsPath("/product/marble-bowl?utm_source=email")).toBe("/product/marble-bowl");
    expect(sanitiseAnalyticsPath("not-a-path")).toBe("/");
  });

  it("uses the confirmed 13-month detailed retention threshold", () => {
    expect(ANALYTICS_RETENTION_MONTHS).toBe(13);
    expect(analyticsRetentionCutoff(new Date("2026-09-13T12:00:00.000Z"))).toBe("2025-08-13T12:00:00.000Z");
  });

  it("calculates funnel continuation and labels observations as non-causal", () => {
    const funnel = buildFunnel({
      productView: 100,
      addToCart: 40,
      checkoutStarted: 20,
      orderSubmitted: 10
    });
    expect(funnel.map((stage) => stage.rateFromPrevious)).toEqual([100, 40, 50, 50]);
    const insights = buildConversionInsights({
      funnel,
      topExitPath: "/product/marble-bowl",
      topExitSessions: 12,
      deviceRows: [
        { device: "desktop", sessions: 20, orders: 4 },
        { device: "mobile", sessions: 20, orders: 1 }
      ],
      totalSessions: 40
    });
    expect(insights.some((item) => /not proof of cause|does not establish causation/i.test(item.detail))).toBe(true);
  });
});
