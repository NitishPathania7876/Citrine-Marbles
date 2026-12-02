import { describe, expect, it } from "vitest";
import { shouldTrackAnalytics } from "./analytics";

describe("analytics consent gating", () => {
  it("tracks only when analytics is enabled and explicitly accepted", () => {
    expect(shouldTrackAnalytics({ analytics_enabled: "true" }, "accepted")).toBe(true);
    expect(shouldTrackAnalytics({ analytics_enabled: "true" }, "declined")).toBe(false);
    expect(shouldTrackAnalytics({ analytics_enabled: "false" }, "accepted")).toBe(false);
    expect(shouldTrackAnalytics({}, null)).toBe(false);
  });
});
