export type ShippingZone = {
  id: string;
  label: string;
  countries: string[];
  transitMinDays: number;
  transitMaxDays: number;
  active: boolean;
};

export type ShippingConfig = {
  enabled: boolean;
  readyHandlingDays: number;
  bufferDays: number;
  note: string;
  zones: ShippingZone[];
};

export type ShippingEstimate = {
  zoneId: string;
  zoneLabel: string;
  preparationDays: number;
  transitMinDays: number;
  transitMaxDays: number;
  bufferDays: number;
  totalMinDays: number;
  totalMaxDays: number;
  estimatedFrom: string;
  estimatedTo: string;
  estimatedAt: string;
};

export const DEFAULT_SHIPPING_ZONES: ShippingZone[] = [
  {
    id: "india",
    label: "India",
    countries: ["IN", "INDIA"],
    transitMinDays: 5,
    transitMaxDays: 10,
    active: true
  },
  {
    id: "international",
    label: "International",
    countries: ["*"],
    transitMinDays: 10,
    transitMaxDays: 25,
    active: true
  }
];

export const DEFAULT_SHIPPING_NOTE =
  "Delivery windows are estimates in business days. Final timing is confirmed after packed dimensions, destination, and fragile-item handling are reviewed.";

function safeDays(value: unknown, fallback: number, maximum = 365) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(0, Math.round(number))) : fallback;
}

function normalizeCountry(value: string) {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function parseShippingZones(value?: string): ShippingZone[] {
  if (!value?.trim()) return DEFAULT_SHIPPING_ZONES.map((zone) => ({ ...zone, countries: [...zone.countries] }));
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) throw new Error("Shipping zones must be an array");
    const zones = parsed
      .slice(0, 30)
      .map((item, index) => {
        const zone = item && typeof item === "object" ? item as Partial<ShippingZone> : {};
        const label = String(zone.label || `Zone ${index + 1}`).trim().slice(0, 80);
        const countries = Array.isArray(zone.countries)
          ? zone.countries.map((country) => String(country).trim()).filter(Boolean).slice(0, 80)
          : [];
        const transitMinDays = safeDays(zone.transitMinDays, 5);
        const transitMaxDays = Math.max(transitMinDays, safeDays(zone.transitMaxDays, transitMinDays));
        return {
          id: String(zone.id || `zone-${index + 1}`).trim().slice(0, 80),
          label,
          countries,
          transitMinDays,
          transitMaxDays,
          active: zone.active !== false
        };
      })
      .filter((zone) => zone.id && zone.label);
    return zones.length ? zones : DEFAULT_SHIPPING_ZONES.map((zone) => ({ ...zone, countries: [...zone.countries] }));
  } catch {
    return DEFAULT_SHIPPING_ZONES.map((zone) => ({ ...zone, countries: [...zone.countries] }));
  }
}

export function getShippingConfig(settings: Record<string, string>): ShippingConfig {
  return {
    enabled: settings.shipping_estimates_enabled !== "false",
    readyHandlingDays: safeDays(settings.shipping_ready_handling_days, 3),
    bufferDays: safeDays(settings.shipping_buffer_days, 2, 30),
    note: settings.shipping_estimate_note?.trim() || DEFAULT_SHIPPING_NOTE,
    zones: parseShippingZones(settings.shipping_zones_json)
  };
}

export function findShippingZone(zones: ShippingZone[], country: string) {
  const active = zones.filter((zone) => zone.active);
  const normalized = normalizeCountry(country);
  const exact = normalized
    ? active.find((zone) => zone.countries.some((candidate) => candidate !== "*" && normalizeCountry(candidate) === normalized))
    : undefined;
  return exact ?? active.find((zone) => zone.countries.includes("*")) ?? active[0] ?? null;
}

function addBusinessDays(start: Date, days: number) {
  const result = new Date(start);
  let remaining = Math.max(0, days);
  while (remaining > 0) {
    result.setUTCDate(result.getUTCDate() + 1);
    const day = result.getUTCDay();
    if (day !== 0 && day !== 6) remaining -= 1;
  }
  return result;
}

function dateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

export function buildShippingEstimate(
  config: ShippingConfig,
  zone: ShippingZone | null,
  preparationDays: number,
  start = new Date()
): ShippingEstimate | null {
  if (!config.enabled || !zone?.active) return null;
  const preparation = safeDays(preparationDays, config.readyHandlingDays);
  const totalMinDays = preparation + zone.transitMinDays + config.bufferDays;
  const totalMaxDays = preparation + zone.transitMaxDays + config.bufferDays;
  return {
    zoneId: zone.id,
    zoneLabel: zone.label,
    preparationDays: preparation,
    transitMinDays: zone.transitMinDays,
    transitMaxDays: zone.transitMaxDays,
    bufferDays: config.bufferDays,
    totalMinDays,
    totalMaxDays,
    estimatedFrom: dateKey(addBusinessDays(start, totalMinDays)),
    estimatedTo: dateKey(addBusinessDays(start, totalMaxDays)),
    estimatedAt: start.toISOString()
  };
}

export function calculateShippingEstimate(
  settings: Record<string, string>,
  country: string,
  preparationDays: number,
  start = new Date()
) {
  const config = getShippingConfig(settings);
  return buildShippingEstimate(config, findShippingZone(config.zones, country), preparationDays, start);
}
