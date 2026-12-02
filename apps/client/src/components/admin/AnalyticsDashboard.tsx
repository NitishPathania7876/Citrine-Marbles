import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  Clock3,
  Eye,
  Globe2,
  MapPin,
  MousePointerClick,
  PackageCheck,
  Save,
  ShoppingBag,
  TrendingUp,
  UsersRound
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { getAnalyticsDashboard } from "@/lib/analytics";
import { adminRequest, type StoreSettings } from "@/lib/storefront";

type RangeDays = 7 | 30 | 90 | 365;
type RankedPage = { path: string; views: number; visitors: number };
type SessionPage = { path: string; sessions: number };
type AnalyticsDashboard = {
  generatedAt: string;
  range: { days: RangeDays; start: string; end: string };
  retentionMonths: number;
  liveWindowMinutes: number;
  traffic: {
    pageViews: number;
    uniqueVisitors: number;
    newVisitors: number;
    returningVisitors: number;
    sessions: number;
    bounceRate: number;
    averageDurationSeconds: number;
  };
  live: {
    activeVisitors: number;
    activeLocations: number;
    pages: Array<{ path: string; visitors: number }>;
    locations: Array<{ country: string; region: string; visitors: number }>;
  };
  pages: RankedPage[];
  entries: SessionPage[];
  exits: SessionPage[];
  geography: Array<{ country: string; region: string; sessions: number }>;
  referrers: Array<{ source: string; sessions: number }>;
  campaigns: Array<{ source: string; medium: string; name: string; sessions: number }>;
  devices: Array<{ device: string; sessions: number }>;
  funnel: Array<{ id: string; label: string; sessions: number; rateFromPrevious: number }>;
  commerce: {
    ordersReceived: number;
    ongoingOrders: number;
    statuses: Record<string, number>;
    submittedOrders: number;
    confirmedOrders: number;
    submittedValueBaseCents: number;
    confirmedValueBaseCents: number;
    averageOrderValueBaseCents: number;
  };
  bestSellers: Array<{
    productId: string;
    productName: string;
    variantId: string;
    variantName: string;
    sku: string;
    units: number;
    baseValueCents: number;
  }>;
  trend: Array<{ day: string; pageViews: number; visitors: number; orders: number; baseValueCents: number }>;
  insights: Array<{ tone: "attention" | "positive" | "neutral"; title: string; detail: string }>;
};

function number(value: number) {
  return new Intl.NumberFormat().format(value);
}

function duration(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${seconds % 60}s`;
}

function money(cents: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);
}

function rangeLabel(days: RangeDays) {
  return days === 365 ? "Last 12 months" : `Last ${days} days`;
}

function EmptyInsight() {
  return (
    <div className="analytics-empty">
      <BarChart3 className="h-7 w-7" />
      <div><strong>Analytics is ready to learn.</strong><p>Visitor, page and funnel information will appear after people accept analytics. Existing order history appears immediately.</p></div>
    </div>
  );
}

export function AnalyticsDashboardPanel() {
  const queryClient = useQueryClient();
  const [days, setDays] = useState<RangeDays>(30);
  const dashboardQuery = useQuery({
    queryKey: ["admin", "analytics", days],
    queryFn: () => getAnalyticsDashboard<AnalyticsDashboard>(days),
    refetchInterval: 60_000
  });
  const settingsQuery = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => adminRequest<{ settings: StoreSettings }>("/settings")
  });
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [consentTitle, setConsentTitle] = useState("Your privacy choices");
  const [consentBody, setConsentBody] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const settings = settingsQuery.data?.settings;
    if (!settings) return;
    setAnalyticsEnabled(settings.analytics_enabled !== "false");
    setConsentTitle(settings.analytics_consent_title || "Your privacy choices");
    setConsentBody(settings.analytics_consent_body || "With your permission, Citrinemarbles uses first-party analytics to understand visits, popular pages and shopping steps. We do not store your raw IP address or send form content into analytics.");
  }, [settingsQuery.data?.settings]);

  const dashboard = dashboardQuery.data;
  const currency = settingsQuery.data?.settings.currency || "USD";
  const conversion = dashboard?.funnel[0]?.sessions
    ? Math.round(((dashboard.funnel[dashboard.funnel.length - 1]?.sessions || 0) / dashboard.funnel[0].sessions) * 1000) / 10
    : 0;
  const maxTrend = useMemo(
    () => Math.max(1, ...(dashboard?.trend.map((item) => item.pageViews) || [1])),
    [dashboard?.trend]
  );
  const maxPageViews = Math.max(1, ...(dashboard?.pages.map((item) => item.views) || [1]));

  const saveSettings = async () => {
    setSaving(true);
    try {
      await adminRequest("/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analytics_enabled: analyticsEnabled ? "true" : "false",
          analytics_consent_title: consentTitle,
          analytics_consent_body: consentBody,
          analytics_retention_months: "13"
        })
      });
      await queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      toast.success("Analytics and consent settings saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Analytics settings could not be saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="analytics-dashboard">
      <div className="analytics-heading">
        <div>
          <p className="eyebrow">Analytics &amp; insights</p>
          <h1 className="admin-title">See what visitors do—and what needs attention.</h1>
          <p>Traffic is consent-based. Commerce figures use your existing Citrinemarbles orders.</p>
        </div>
        <div className="analytics-range">
          <Label htmlFor="analytics-range">Reporting period</Label>
          <select id="analytics-range" className="form-control" value={days} onChange={(event) => setDays(Number(event.target.value) as RangeDays)}>
            {[7, 30, 90, 365].map((value) => <option key={value} value={value}>{rangeLabel(value as RangeDays)}</option>)}
          </select>
        </div>
      </div>

      {dashboardQuery.isPending && <div className="empty-state mt-8">Preparing your dashboard…</div>}
      {dashboardQuery.isError && <div className="empty-state mt-8">Analytics could not be loaded. Refresh the page or try a different period.</div>}

      {dashboard && (
        <>
          <div className="analytics-kpi-grid">
            {[
              { icon: Activity, label: "Active now", value: number(dashboard.live.activeVisitors), detail: `Activity in the last ${dashboard.liveWindowMinutes} minutes` },
              { icon: UsersRound, label: "Visitors", value: number(dashboard.traffic.uniqueVisitors), detail: `${number(dashboard.traffic.newVisitors)} new · ${number(dashboard.traffic.returningVisitors)} returning` },
              { icon: Eye, label: "Page views", value: number(dashboard.traffic.pageViews), detail: `${number(dashboard.traffic.sessions)} sessions` },
              { icon: MousePointerClick, label: "Visit-to-order funnel", value: `${conversion}%`, detail: "Product-view sessions reaching order submission" },
              { icon: ShoppingBag, label: "Orders received", value: number(dashboard.commerce.ordersReceived), detail: `${number(dashboard.commerce.ongoingOrders)} ongoing` },
              { icon: TrendingUp, label: "Order request value", value: money(dashboard.commerce.submittedValueBaseCents, currency), detail: `${money(dashboard.commerce.averageOrderValueBaseCents, currency)} average before payment` }
            ].map((item) => (
              <article className="analytics-kpi" key={item.label}>
                <item.icon className="h-5 w-5" />
                <p>{item.label}</p>
                <strong>{item.value}</strong>
                <span>{item.detail}</span>
              </article>
            ))}
          </div>

          <div className="analytics-grid analytics-grid-wide">
            <section className="analytics-card analytics-trend-card">
              <div className="analytics-card-heading">
                <div><p className="eyebrow">Traffic trend</p><h2>Visits across {rangeLabel(days).toLowerCase()}</h2></div>
                <span>Consent-based</span>
              </div>
              {dashboard.traffic.sessions ? (
                <div className="analytics-bars" aria-label="Daily page views">
                  {dashboard.trend.map((item) => (
                    <div className="analytics-bar-column" key={item.day} title={`${item.day}: ${item.pageViews} page views, ${item.visitors} visitors`}>
                      <div className="analytics-bar" style={{ height: `${Math.max(3, (item.pageViews / maxTrend) * 100)}%` }} />
                      {(days <= 30 || item.day.endsWith("-01")) && <span>{new Date(`${item.day}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: days <= 30 ? "numeric" : undefined, timeZone: "UTC" })}</span>}
                    </div>
                  ))}
                </div>
              ) : <EmptyInsight />}
              <div className="analytics-quality-row">
                <div><Clock3 className="h-4 w-4" /><span>Average session</span><strong>{duration(dashboard.traffic.averageDurationSeconds)}</strong></div>
                <div><MousePointerClick className="h-4 w-4" /><span>Single-page sessions</span><strong>{dashboard.traffic.bounceRate}%</strong></div>
              </div>
            </section>

            <section className="analytics-card analytics-live-card">
              <div className="analytics-card-heading">
                <div><p className="eyebrow">Live estimate</p><h2>Visitors on the Website now</h2></div>
                <span className="analytics-live-dot">{dashboard.live.activeVisitors} active</span>
              </div>
              <div className="analytics-live-summary">
                <strong>{number(dashboard.live.activeVisitors)}</strong>
                <span>active visitors across {number(dashboard.live.activeLocations)} locations</span>
              </div>
              <div className="analytics-mini-list">
                {(dashboard.live.pages.length ? dashboard.live.pages : [{ path: "No consented activity in the last five minutes", visitors: 0 }]).map((item) => (
                  <div key={item.path}><span>{item.path}</span><strong>{item.visitors}</strong></div>
                ))}
              </div>
              <p className="analytics-fine-print">“Active” is an estimate based on a page view or heartbeat within five minutes, not an exact socket count.</p>
            </section>
          </div>

          <div className="analytics-grid">
            <section className="analytics-card">
              <div className="analytics-card-heading"><div><p className="eyebrow">Conversion funnel</p><h2>Where shopping sessions continue or stop</h2></div></div>
              <div className="analytics-funnel">
                {dashboard.funnel.map((stage, index) => (
                  <div className="analytics-funnel-row" key={stage.id}>
                    <div><span>{index + 1}</span><strong>{stage.label}</strong></div>
                    <div className="analytics-funnel-value"><strong>{number(stage.sessions)}</strong><span>{index ? `${stage.rateFromPrevious}% continued` : "starting sessions"}</span></div>
                    <div className="analytics-funnel-track"><span style={{ width: `${Math.max(stage.sessions ? 8 : 0, dashboard.funnel[0]?.sessions ? (stage.sessions / dashboard.funnel[0].sessions) * 100 : 0)}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>

            <section className="analytics-card">
              <div className="analytics-card-heading"><div><p className="eyebrow">Order operations</p><h2>Status at a glance</h2></div><PackageCheck className="h-5 w-5" /></div>
              <div className="analytics-status-grid">
                {[
                  ["Awaiting payment", "pending_payment"],
                  ["Confirmed", "confirmed"],
                  ["Processing", "processing"],
                  ["Shipped", "shipped"],
                  ["Delivered", "completed"],
                  ["Cancelled", "cancelled"]
                ].map(([label, key]) => <div key={key}><span>{label}</span><strong>{number(dashboard.commerce.statuses[key] || 0)}</strong></div>)}
              </div>
              <div className="analytics-value-note">
                <span>Confirmed/fulfilling value</span>
                <strong>{money(dashboard.commerce.confirmedValueBaseCents, currency)}</strong>
                <small>Base-currency subtotal for confirmed, processing, shipped and completed orders. It is not presented as settled payment revenue.</small>
              </div>
            </section>
          </div>

          <div className="analytics-grid">
            <section className="analytics-card">
              <div className="analytics-card-heading"><div><p className="eyebrow">Popular pages</p><h2>What receives the most attention</h2></div><Eye className="h-5 w-5" /></div>
              <div className="analytics-ranked-list">
                {dashboard.pages.length ? dashboard.pages.map((page, index) => (
                  <div key={page.path}>
                    <span className="analytics-rank">{index + 1}</span>
                    <div><strong>{page.path}</strong><small>{number(page.visitors)} visitors</small><i style={{ width: `${(page.views / maxPageViews) * 100}%` }} /></div>
                    <b>{number(page.views)}</b>
                  </div>
                )) : <EmptyInsight />}
              </div>
            </section>

            <section className="analytics-card">
              <div className="analytics-card-heading"><div><p className="eyebrow">Best-selling SKUs</p><h2>Products generating order demand</h2></div><ShoppingBag className="h-5 w-5" /></div>
              <div className="analytics-table-wrap">
                <table className="analytics-table">
                  <thead><tr><th>Product / SKU</th><th>Units</th><th>Base value</th></tr></thead>
                  <tbody>
                    {dashboard.bestSellers.length ? dashboard.bestSellers.map((item) => (
                      <tr key={`${item.variantId}-${item.sku}`}>
                        <td><strong>{item.productName}</strong><span>{item.variantName} · {item.sku}</span></td>
                        <td>{number(item.units)}</td>
                        <td>{money(item.baseValueCents, currency)}</td>
                      </tr>
                    )) : <tr><td colSpan={3}>No non-cancelled order items in this period.</td></tr>}
                  </tbody>
                </table>
              </div>
              <p className="analytics-fine-print">Ranked from submitted, non-cancelled orders. Payment remains a separate confirmation step.</p>
            </section>
          </div>

          <div className="analytics-grid analytics-grid-thirds">
            <section className="analytics-card">
              <div className="analytics-card-heading"><div><p className="eyebrow">Visitor location</p><h2>Country &amp; region</h2></div><MapPin className="h-5 w-5" /></div>
              <div className="analytics-mini-list">
                {(dashboard.geography.length ? dashboard.geography : [{ country: "No location data", region: "", sessions: 0 }]).map((item) => (
                  <div key={`${item.country}-${item.region}`}><span>{item.country}{item.region && item.region !== "Unknown" ? ` · ${item.region}` : ""}</span><strong>{item.sessions}</strong></div>
                ))}
              </div>
            </section>
            <section className="analytics-card">
              <div className="analytics-card-heading"><div><p className="eyebrow">Acquisition</p><h2>How visitors arrive</h2></div><Globe2 className="h-5 w-5" /></div>
              <div className="analytics-mini-list">
                {(dashboard.referrers.length ? dashboard.referrers : [{ source: "No referral data", sessions: 0 }]).map((item) => (
                  <div key={item.source}><span>{item.source}</span><strong>{item.sessions}</strong></div>
                ))}
              </div>
            </section>
            <section className="analytics-card">
              <div className="analytics-card-heading"><div><p className="eyebrow">Devices</p><h2>Where people browse</h2></div><Activity className="h-5 w-5" /></div>
              <div className="analytics-mini-list">
                {(dashboard.devices.length ? dashboard.devices : [{ device: "No device data", sessions: 0 }]).map((item) => (
                  <div key={item.device}><span className="capitalize">{item.device}</span><strong>{item.sessions}</strong></div>
                ))}
              </div>
            </section>
          </div>

          <section className="analytics-card">
            <div className="analytics-card-heading"><div><p className="eyebrow">Observed opportunities</p><h2>What may deserve your attention</h2></div><TrendingUp className="h-5 w-5" /></div>
            <div className="analytics-insight-grid">
              {dashboard.insights.map((insight) => (
                <article key={insight.title} className={`analytics-insight analytics-insight-${insight.tone}`}>
                  <strong>{insight.title}</strong><p>{insight.detail}</p>
                </article>
              ))}
            </div>
            <p className="analytics-fine-print">These cards highlight measured drop-offs and correlations. They do not prove why a visitor behaved in a particular way.</p>
          </section>
        </>
      )}

      <details className="analytics-settings">
        <summary>
          <div><p className="eyebrow">Tracking settings</p><strong>Consent, privacy copy &amp; retention</strong></div>
          <span>{analyticsEnabled ? "Enabled with consent" : "Disabled"}</span>
        </summary>
        <div className="analytics-settings-body">
          <div className="analytics-setting-toggle">
            <div><strong>Consent-based analytics</strong><p>When disabled, the Website stops accepting new visitor analytics events. Existing order reports remain available.</p></div>
            <Switch checked={analyticsEnabled} onCheckedChange={setAnalyticsEnabled} aria-label="Enable consent-based analytics" />
          </div>
          <div className="form-grid">
            <div><Label htmlFor="analytics-consent-heading">Consent heading</Label><Input id="analytics-consent-heading" className="mt-2" value={consentTitle} onChange={(event) => setConsentTitle(event.target.value)} /></div>
            <div className="sm:col-span-2"><Label htmlFor="analytics-consent-copy">Consent explanation</Label><Textarea id="analytics-consent-copy" className="mt-2" rows={4} value={consentBody} onChange={(event) => setConsentBody(event.target.value)} /></div>
          </div>
          <div className="analytics-retention-note"><strong>13-month detailed retention</strong><span>Anonymous daily totals may remain longer. Raw IP addresses and customer-entered form content are not collected.</span></div>
          <Button type="button" onClick={saveSettings} disabled={saving}><Save className="h-4 w-4" />{saving ? "Saving…" : "Save analytics settings"}</Button>
        </div>
      </details>
    </div>
  );
}
