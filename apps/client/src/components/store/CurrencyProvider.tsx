import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getPublicSettings, getRate, type StoreSettings } from "@/lib/storefront";

type CurrencyContextValue = {
  settings: StoreSettings;
  baseCurrency: string;
  currency: string;
  supportedCurrencies: string[];
  rate: number;
  rateDate: string;
  rateUnavailable: boolean;
  setCurrency: (currency: string) => void;
  format: (baseCents: number) => string;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

const regionCurrency: Record<string, string> = {
  US: "USD",
  GB: "GBP",
  IN: "INR",
  AU: "AUD",
  CA: "CAD",
  SG: "SGD",
  AE: "AED",
  JP: "JPY",
  AT: "EUR",
  BE: "EUR",
  DE: "EUR",
  ES: "EUR",
  FI: "EUR",
  FR: "EUR",
  GR: "EUR",
  IE: "EUR",
  IT: "EUR",
  NL: "EUR",
  PT: "EUR"
};

function inferCurrency(supported: string[], fallback: string) {
  if (typeof navigator === "undefined") return fallback;
  const locales = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const locale of locales) {
    const region = locale.split("-")[1]?.toUpperCase();
    const candidate = region ? regionCurrency[region] : undefined;
    if (candidate && supported.includes(candidate)) return candidate;
  }
  return fallback;
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>({
    brand_name: "Citrinemarbles",
    tagline: "Sculpted by hand. Designed for considered homes.",
    currency: "USD",
    supported_currencies: "USD,EUR,GBP,INR,AUD,CAD,SGD,AED,JPY"
  });
  const [currency, setCurrencyState] = useState("USD");
  const [rate, setRate] = useState(1);
  const [rateDate, setRateDate] = useState("");
  const [rateUnavailable, setRateUnavailable] = useState(false);

  const baseCurrency = (settings.currency || "USD").toUpperCase();
  const supportedCurrencies = useMemo(
    () =>
      (settings.supported_currencies || baseCurrency)
        .split(",")
        .map((item) => item.trim().toUpperCase())
        .filter((item, index, all) => /^[A-Z]{3}$/.test(item) && all.indexOf(item) === index),
    [baseCurrency, settings.supported_currencies]
  );

  useEffect(() => {
    let active = true;
    void getPublicSettings()
      .then(({ settings: incoming }) => {
        if (!active) return;
        setSettings((current) => ({ ...current, ...incoming }));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const stored = (() => {
      try {
        return localStorage.getItem("stoneplatter-currency") ?? "";
      } catch {
        return "";
      }
    })();
    const next = supportedCurrencies.includes(stored)
      ? stored
      : inferCurrency(supportedCurrencies, baseCurrency);
    setCurrencyState(next);
  }, [baseCurrency, supportedCurrencies]);

  useEffect(() => {
    let active = true;
    if (currency === baseCurrency) {
      setRate(1);
      setRateDate(new Date().toISOString().slice(0, 10));
      setRateUnavailable(false);
      return () => {
        active = false;
      };
    }
    void getRate(baseCurrency, currency)
      .then(({ rate: incoming }) => {
        if (!active) return;
        setRate(incoming.rate);
        setRateDate(incoming.date);
        setRateUnavailable(false);
      })
      .catch(() => {
        if (!active) return;
        setCurrencyState(baseCurrency);
        setRate(1);
        setRateDate("");
        setRateUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, [baseCurrency, currency]);

  const setCurrency = (next: string) => {
    const normalized = next.toUpperCase();
    if (!supportedCurrencies.includes(normalized)) return;
    setCurrencyState(normalized);
    try {
      localStorage.setItem("stoneplatter-currency", normalized);
    } catch {
      // Currency still updates for the current page.
    }
  };

  const format = (baseCents: number) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "JPY" ? 0 : 2
    }).format((baseCents * rate) / 100);

  return (
    <CurrencyContext.Provider
      value={{
        settings,
        baseCurrency,
        currency,
        supportedCurrencies,
        rate,
        rateDate,
        rateUnavailable,
        setCurrency,
        format
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error("useCurrency must be used inside CurrencyProvider");
  return value;
}
