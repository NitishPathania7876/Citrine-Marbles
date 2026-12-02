import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/components/store/CurrencyProvider";
import {
  readAnalyticsConsent,
  saveAnalyticsConsent,
  sendAnalyticsEvent,
  type AnalyticsConsent,
  type AnalyticsEventDetails,
  type AnalyticsEventName
} from "@/lib/analytics";

type AnalyticsContextValue = {
  consent: AnalyticsConsent;
  trackingEnabled: boolean;
  openPreferences: () => void;
  track: (eventName: AnalyticsEventName, details?: AnalyticsEventDetails) => void;
};

const AnalyticsContext = createContext<AnalyticsContextValue | null>(null);

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { settings } = useCurrency();
  const [consent, setConsent] = useState<AnalyticsConsent>(null);
  const [ready, setReady] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const analyticsEnabled = settings.analytics_enabled !== "false";
  const trackingEnabled = analyticsEnabled && consent === "accepted";

  useEffect(() => {
    setConsent(readAnalyticsConsent());
    setReady(true);
  }, []);

  const track = useCallback((eventName: AnalyticsEventName, details: AnalyticsEventDetails = {}) => {
    if (!analyticsEnabled || consent !== "accepted") return;
    void sendAnalyticsEvent(eventName, details).catch(() => undefined);
  }, [analyticsEnabled, consent]);

  useEffect(() => {
    if (!trackingEnabled || location.pathname === "/admin" || location.pathname.startsWith("/admin/")) return;
    const timer = window.setTimeout(() => {
      track("page_view", {
        path: `${location.pathname}${location.search}`,
        pageTitle: document.title
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search, track, trackingEnabled]);

  useEffect(() => {
    if (!trackingEnabled || location.pathname === "/admin" || location.pathname.startsWith("/admin/")) return;
    const heartbeat = () => track("heartbeat", { path: `${location.pathname}${location.search}` });
    const timer = window.setInterval(heartbeat, 60_000);
    return () => window.clearInterval(timer);
  }, [location.pathname, location.search, track, trackingEnabled]);

  const choose = (next: Exclude<AnalyticsConsent, null>) => {
    saveAnalyticsConsent(next);
    setConsent(next);
    setPreferencesOpen(false);
  };
  const showBanner = ready && analyticsEnabled && (consent === null || preferencesOpen);
  const value = useMemo<AnalyticsContextValue>(() => ({
    consent,
    trackingEnabled,
    openPreferences: () => setPreferencesOpen(true),
    track
  }), [consent, track, trackingEnabled]);

  return (
    <AnalyticsContext.Provider value={value}>
      {children}
      {showBanner && (
        <section className="analytics-consent" role="dialog" aria-modal="true" aria-labelledby="analytics-consent-title">
          <div>
            <p className="eyebrow">Privacy</p>
            <h2 id="analytics-consent-title">{settings.analytics_consent_title || "Your privacy choices"}</h2>
            <p>{settings.analytics_consent_body || "With your permission, Citrinemarbles uses first-party analytics to understand visits, popular pages and shopping steps. We do not store your raw IP address or send form content into analytics."}</p>
            <Link to="/privacy">Read the privacy notice</Link>
          </div>
          <div className="analytics-consent-actions">
            <Button type="button" variant="outline" onClick={() => choose("declined")}>Decline analytics</Button>
            <Button type="button" onClick={() => choose("accepted")}>Allow analytics</Button>
          </div>
        </section>
      )}
    </AnalyticsContext.Provider>
  );
}

export function useAnalytics() {
  const value = useContext(AnalyticsContext);
  if (!value) throw new Error("useAnalytics must be used inside AnalyticsProvider");
  return value;
}
