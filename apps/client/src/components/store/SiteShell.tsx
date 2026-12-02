import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { authClient } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { useCurrency } from "./CurrencyProvider";
import { BrandLogo } from "./BrandLogo";
import { useAnalytics } from "./AnalyticsProvider";
import { CustomLuxuryCursor, HairlinePreloader } from "./CinematicMotion";
import { FloatingWhatsAppButton } from "./ShowroomSections";

const publicNavigation = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Products" },
  { to: "/category/wedding-event-gifts", label: "Wedding & Event Gifts" },
  { to: "/about", label: "About us" },
  { to: "/craftsmanship", label: "Craftsmanship" },
  { to: "/contact", label: "Contact us" }
];

const headingFontValues: Record<string, string> = {
  "cormorant-garamond": '"Cormorant Garamond", "Playfair Display", Georgia, serif',
  "playfair-display": '"Playfair Display", "Cormorant Garamond", Georgia, serif',
  "dm-serif-display": '"DM Serif Display", Georgia, serif',
  "libre-baskerville": '"Libre Baskerville", Georgia, serif'
};

const bodyFontValues: Record<string, string> = {
  "plus-jakarta-sans": '"Plus Jakarta Sans", "Inter", ui-sans-serif, system-ui, sans-serif',
  inter: '"Inter", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  "fira-sans": '"Fira Sans", ui-sans-serif, system-ui, sans-serif',
  "source-sans-3": '"Source Sans 3", ui-sans-serif, system-ui, sans-serif',
  lato: '"Lato", ui-sans-serif, system-ui, sans-serif'
};

function editableLinks(value: string | undefined, fallback: typeof publicNavigation) {
  const links = (value || "")
    .split("\n")
    .map((line) => line.split("|").map((part) => part.trim()))
    .filter((entry) => entry.length >= 2 && entry[0] && entry[1]?.startsWith("/"))
    .map(([label, to]) => ({ label, to }));
  return links.length ? links : fallback;
}

export function SiteShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const { currency, supportedCurrencies, setCurrency, settings, rateUnavailable } = useCurrency();
  const { openPreferences } = useAnalytics();
  const isHome = location.pathname === "/";
  const isTransparentHeroHeader = isHome && !scrolled && !menuOpen;

  const navigation = editableLinks(settings.navigation_links, publicNavigation);
  const footerNavigation = editableLinks(settings.footer_links, [
    { to: "/shop", label: "Products" },
    { to: "/category/wedding-event-gifts", label: "Wedding & Event Gifts" },
    { to: "/about", label: "About us" },
    { to: "/care-guide", label: "Marble care" },
    { to: "/faq", label: "FAQ" }
  ]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const headingFont =
      headingFontValues[settings.heading_font_family || "cormorant-garamond"] ||
      headingFontValues["cormorant-garamond"];
    const bodyFont =
      bodyFontValues[settings.body_font_family || "plus-jakarta-sans"] ||
      bodyFontValues["plus-jakarta-sans"];
    const baseFontSize = ["15", "16", "17", "18"].includes(settings.base_font_size) ? settings.base_font_size : "16";
    const headingScale = ["0.9", "1", "1.1"].includes(settings.heading_scale) ? settings.heading_scale : "1";
    root.dataset.scrollMode = settings.section_scroll_mode || "smooth";
    root.dataset.sectionHeight = settings.section_height_mode || "full";
    root.dataset.headingScale = headingScale;
    root.style.setProperty("--store-heading-font", headingFont);
    root.style.setProperty("--store-body-font", bodyFont);
    root.style.setProperty("--store-base-size", `${baseFontSize}px`);
    return () => {
      delete root.dataset.scrollMode;
      delete root.dataset.sectionHeight;
      delete root.dataset.headingScale;
      root.style.removeProperty("--store-heading-font");
      root.style.removeProperty("--store-body-font");
      root.style.removeProperty("--store-base-size");
    };
  }, [
    settings.base_font_size,
    settings.body_font_family,
    settings.heading_font_family,
    settings.heading_scale,
    settings.section_height_mode,
    settings.section_scroll_mode
  ]);

  const signOut = async () => {
    await authClient.signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <HairlinePreloader />
      <CustomLuxuryCursor />
      {!isTransparentHeroHeader && (
        <div className="announcement">
          <span>Hand-finished architectural stone &amp; marble from Udaipur</span>
          <span className="hidden sm:inline text-[#C8A45D]">·</span>
          <span className="hidden sm:inline">Bespoke slab consultations &amp; personal order confirmation</span>
        </div>
      )}
      <header
        className={`site-header ${
          isTransparentHeroHeader ? "site-header-transparent" : "site-header-glass"
        } ${isHome ? "site-header-fixed" : "site-header-sticky"}`}
      >
        <div className="site-container flex h-20 items-center justify-between gap-6">
          <Link to="/" className="brand-link" aria-label="Citrinemarbles home">
            <span className={isTransparentHeroHeader ? "brand-logo-hero-pill" : ""}>
              <BrandLogo className="site-logo" />
            </span>
          </Link>
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }: { isActive: boolean }) =>
                  `nav-link ${isActive ? "nav-link-active" : ""} ${isTransparentHeroHeader ? "nav-link-light" : ""}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="currency-select">Display currency</label>
            <select
              id="currency-select"
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              className={`currency-select ${isTransparentHeroHeader ? "currency-select-light" : ""}`}
              aria-label="Display currency"
            >
              {supportedCurrencies.map((item) => <option key={item}>{item}</option>)}
            </select>
            <Link
              className={`icon-link ${isTransparentHeroHeader ? "icon-link-light" : ""}`}
              to={session?.user ? "/account" : "/auth"}
              aria-label="Account"
            >
              <UserRound className="h-5 w-5" />
            </Link>
            <Link
              className={`icon-link ${isTransparentHeroHeader ? "icon-link-light" : ""}`}
              to="/cart"
              aria-label="Shopping cart"
            >
              <ShoppingBag className="h-5 w-5" />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className={`lg:hidden ${isTransparentHeroHeader ? "text-white hover:bg-white/10 hover:text-[#C5A059]" : ""}`}
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {menuOpen && (
          <nav className="mobile-nav lg:hidden" aria-label="Mobile navigation">
            {navigation.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={() => setMenuOpen(false)}>
                {item.label}
              </NavLink>
            ))}
            {session?.user && (
              <button type="button" onClick={signOut}>Sign out</button>
            )}
          </nav>
        )}
      </header>
      {rateUnavailable && (
        <div className="rate-notice">Currency conversion is temporarily unavailable. Prices are shown in the base currency.</div>
      )}
      <main>{children}</main>
      <footer className="site-footer viewport-section viewport-footer">
        <div className="site-container grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.35fr_.8fr_.8fr_1fr]">
          <div>
            <BrandLogo className="footer-logo" />
            <p className="mt-4 max-w-md text-sm leading-7 text-white/70">
              {settings.tagline || "Premium handcrafted marble décor & architectural stone from Udaipur, Rajasthan. Authentic. Elegant. Timeless."}
            </p>
            <p className="mt-5 text-xs leading-6 text-white/45">
              Product details and prices marked as samples should be updated by the administrator before public launch.
            </p>
            {(settings.instagram_url?.startsWith("https://") || settings.facebook_url?.startsWith("https://")) && (
              <div className="mt-5 flex gap-3">
                {settings.instagram_url?.startsWith("https://") && <a className="footer-social" href={settings.instagram_url} target="_blank" rel="noreferrer" aria-label="Citrinemarbles on Instagram"><span aria-hidden="true">IG</span></a>}
                {settings.facebook_url?.startsWith("https://") && <a className="footer-social" href={settings.facebook_url} target="_blank" rel="noreferrer" aria-label="Citrinemarbles on Facebook"><span aria-hidden="true">FB</span></a>}
              </div>
            )}
          </div>
          <div>
            <p className="footer-heading">Explore</p>
            <div className="footer-links">
              {footerNavigation.map((item) => <Link to={item.to} key={`${item.to}-${item.label}`}>{item.label}</Link>)}
            </div>
          </div>
          <div>
            <p className="footer-heading">Information</p>
            <div className="footer-links">
              <Link to="/shipping-returns">Shipping &amp; returns</Link>
              <Link to="/terms">Terms &amp; conditions</Link>
              <Link to="/privacy">Privacy policy</Link>
              <button type="button" onClick={openPreferences}>Privacy preferences</button>
              <Link to="/contact">Contact us</Link>
              {session?.user && <Link to="/admin">Admin</Link>}
            </div>
          </div>
          <div>
            <p className="footer-heading">Contact</p>
            <div className="footer-links not-italic">
              <span>{settings.address || "Udaipur, Rajasthan"}</span>
              {settings.contact_phone && <a href={`tel:${settings.contact_phone}`}>{settings.contact_phone}</a>}
              {settings.contact_email && <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a>}
            </div>
          </div>
        </div>
        <div className="border-t border-[#C5A059]/20">
          <div className="site-container flex flex-col gap-2 py-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getUTCFullYear()} Citrinemarbles</span>
            <span>Udaipur Architectural Stone &amp; Marble Showroom</span>
          </div>
        </div>
      </footer>
      <FloatingWhatsAppButton />
    </div>
  );
}
