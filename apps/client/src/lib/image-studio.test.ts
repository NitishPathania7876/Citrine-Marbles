import { describe, expect, it } from "vitest";
import { DEFAULT_IMAGE_STUDIO_SETTINGS, interpretImageDescription } from "./image-studio";

describe("interpretImageDescription", () => {
  it("keeps a balanced product-safe default for an empty description", () => {
    const result = interpretImageDescription("");
    expect(result.settings).toEqual(DEFAULT_IMAGE_STUDIO_SETTINGS);
    expect(result.notes).toEqual(["balanced natural enhancement"]);
  });

  it("translates a clean spacious request into a bright contained presentation", () => {
    const result = interpretImageDescription("Bright clean ivory catalogue, show the full product with more space");
    expect(result.settings.background).toBe("ivory");
    expect(result.settings.brightness).toBeGreaterThan(105);
    expect(result.settings.frameScale).toBe(78);
    expect(result.settings.vignette).toBe(0);
  });

  it("translates a warm gallery request without changing product geometry", () => {
    const result = interpretImageDescription("Warm champagne gallery style with a soft shadow");
    expect(result.settings.warmth).toBe(9);
    expect(result.settings.contrast).toBe(112);
    expect(result.settings.shadow).toBe(22);
    expect(result.settings.frameScale).toBe(DEFAULT_IMAGE_STUDIO_SETTINGS.frameScale);
  });
});
