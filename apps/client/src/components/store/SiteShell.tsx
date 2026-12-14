import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  UserRound,
  X
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { authClient } from "@/lib/auth";
import {
  BOUTIQUE_PRODUCTS,
  TRUST_BAR_ITEMS,
  buildConciergeWhatsappLink,
  formatInr
} from "@/lib/boutique-catalog";
import { useCartDrawer } from "./CartDrawerProvider";
import { useCurrency } from "./CurrencyProvider";
import { BrandLogo } from "./BrandLogo";
import { NewsletterForm } from "./NewsletterForm";
import { useAnalytics } from "./AnalyticsProvider";

type DropdownLink = {
  label: string;
  to: string;
};

const SHOP_ALL_DROPDOWN: DropdownLink[] = [
  { label: "Marble Wash Basins", to: "/category/marble-wash-basins" },
  { label: "Handcrafted Marble Bowls", to: "/category/bowls" },
  { label: "Marble Decorative Trays", to: "/category/decorative-trays" },
  { label: "Marble Bathroom Sets", to: "/category/bath-accessories" },
  { label: "Mandir & Urli Decor", to: "/category/mandir-urli-decor" },
  { label: "Architectural Marble Slabs", to: "/category/architectural-marble-slabs" }
];

const GIFTS_DROPDOWN: DropdownLink[] = [
  { label: "Wedding & Trousseau Gifts", to: "/gifts" },
  { label: "Corporate Gifting", to: "/gifts?tag=corporate" },
  { label: "Gifts Under ₹1,500", to: "/gifts?budget=under-1500" },
  { label: "Gifts Under ₹3,000", to: "/gifts?budget=under-3000" },
  { label: "Gifts Under ₹5,000", to: "/gifts?budget=under-5000" },
  { label: "Luxury Hampers Under ₹8,000", to: "/gifts?budget=luxury-hampers" }
];

export function SiteShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<"shop" | "gifts" | null>(null);
  const [mobileSubmenu, setMobileSubmenu] = useState<"shop" | "gifts" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [trustIndex, setTrustIndex] = useState(0);

  const location = useLocation();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const { settings } = useCurrency();
  const { openPreferences } = useAnalytics();
  const {
    items: bagItems,
    totalCount,
    subtotalInr,
    isOpen: bagOpen,
    openDrawer,
    closeDrawer,
    updateQuantity,
    removeItem
  } = useCartDrawer();

  useEffect(() => {
    setMenuOpen(false);
    setOpenDropdown(null);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setTrustIndex((prev) => (prev + 1) % TRUST_BAR_ITEMS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return BOUTIQUE_PRODUCTS.slice(0, 4);
    return BOUTIQUE_PRODUCTS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.stoneColor.toLowerCase().includes(q) ||
        item.finish.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchTerm]);

  const signOut = async () => {
    await authClient.signOut();
    setMenuOpen(false);
    navigate("/");
  };

  const brandAddress = settings.address?.trim() || "Udaipur, Rajasthan, India";
  const contactPhone = settings.contact_phone?.trim() || "";
  const contactEmail = settings.contact_email?.trim() || "contact@citrinemarbles.com";

  const bagWhatsappMessage = useMemo(() => {
    if (!bagItems.length) {
      return "Hello Citrine Marbles, I would like assistance choosing handcrafted marble pieces.";
    }
    const lines = bagItems.map(
      (item) => `• ${item.name} (${item.variantLabel}) × ${item.quantity} — ${formatInr(item.unitPriceInr * item.quantity)}`
    );
    return `Hello Citrine Marbles, I would like to confirm my order / inquiry:\n${lines.join("\n")}\nEstimated Subtotal: ${formatInr(subtotalInr)}`;
  }, [bagItems, subtotalInr]);

  const bagWhatsappHref = buildConciergeWhatsappLink(settings, bagWhatsappMessage);
  const conciergeFloatHref = buildConciergeWhatsappLink(
    settings,
    "Hello Citrine Marbles, I would like personal assistance with marble home decor / architectural slabs."
  );

  return (
    <div className="min-h-screen w-full max-w-full bg-[#FFFFFF] text-[#222222] selection:bg-[#EFE6D8] selection:text-[#222222]">
      {/* 1. Top Rotating Trust Bar (#EFECE6) */}
      <div className="light-trust-bar py-2 px-3 sm:px-4">
        <div className="site-container flex items-center justify-center text-center">
          <p className="hidden text-[11px] font-medium tracking-[0.14em] uppercase lg:flex items-center gap-3 text-[#46423D]">
            <span>{TRUST_BAR_ITEMS[0]}</span>
            <span className="text-[#B89B72]">•</span>
            <span>{TRUST_BAR_ITEMS[1]}</span>
            <span className="text-[#B89B72]">•</span>
            <span>{TRUST_BAR_ITEMS[2]}</span>
          </p>
          <p
            key={trustIndex}
            className="text-[10px] sm:text-[11px] font-medium leading-tight tracking-[0.08em] uppercase text-[#46423D] lg:hidden break-words max-w-full"
          >
            {TRUST_BAR_ITEMS[trustIndex]}
          </p>
        </div>
      </div>

      {/* 2. Sticky Pure White Header — Single Compact Row on Mobile & Desktop */}
      <header
        className={`light-sticky-header ${scrolled ? "is-scrolled" : ""}`}
        onMouseLeave={() => setOpenDropdown(null)}
      >
        <div className="site-container grid grid-cols-[44px_1fr_auto] items-center h-16 sm:h-20 gap-2 lg:flex lg:justify-between lg:gap-4">
          {/* Mobile menu button (Left on < lg) */}
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center text-[#222222] hover:bg-[#F8F5F0] lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Centered on Mobile, Left on Desktop */}
          <Link
            to="/"
            className="justify-self-center lg:justify-self-start shrink-0 max-w-full"
            aria-label="Citrine Marbles Home"
          >
            <BrandLogo compactMobile />
          </Link>

          {/* Primary Navigation (Desktop >= 1024px) */}
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }: { isActive: boolean }) =>
                `inline-flex min-h-[44px] items-center text-[12px] font-medium uppercase tracking-[0.14em] transition-colors border-b ${
                  isActive
                    ? "border-[#B89B72] text-[#222222]"
                    : "border-transparent text-[#6E6A64] hover:text-[#222222]"
                }`
              }
            >
              Home
            </NavLink>

            {/* Shop All Dropdown */}
            <div className="relative" onMouseEnter={() => setOpenDropdown("shop")}>
              <button
                type="button"
                onClick={() => setOpenDropdown((cur) => (cur === "shop" ? null : "shop"))}
                aria-expanded={openDropdown === "shop"}
                className={`inline-flex min-h-[44px] items-center gap-1 text-[12px] font-medium uppercase tracking-[0.14em] transition-colors border-b ${
                  location.pathname.startsWith("/shop") || location.pathname.startsWith("/category")
                    ? "border-[#B89B72] text-[#222222]"
                    : "border-transparent text-[#6E6A64] hover:text-[#222222]"
                }`}
              >
                Shop All
                <ChevronDown className="h-3.5 w-3.5 text-[#B89B72]" />
              </button>

              {openDropdown === "shop" && (
                <div className="absolute left-0 top-full pt-2 w-72 z-50">
                  <div className="border border-[#E8E1D7] bg-white p-4 shadow-xl">
                    <Link
                      to="/shop"
                      className="flex min-h-[44px] items-center pb-2 mb-2 border-b border-[#F0EAE0] text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B89B72] hover:text-[#222222]"
                    >
                      View All Collections →
                    </Link>
                    <ul className="space-y-0.5">
                      {SHOP_ALL_DROPDOWN.map((item) => (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            className="flex min-h-[44px] items-center px-2.5 text-[13px] text-[#222222] transition-colors hover:bg-[#F8F5F0] hover:text-[#B89B72]"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            <NavLink
              to="/best-sellers"
              className={({ isActive }: { isActive: boolean }) =>
                `inline-flex min-h-[44px] items-center text-[12px] font-medium uppercase tracking-[0.14em] transition-colors border-b ${
                  isActive
                    ? "border-[#B89B72] text-[#222222]"
                    : "border-transparent text-[#6E6A64] hover:text-[#222222]"
                }`
              }
            >
              Best Sellers
            </NavLink>

            {/* The Gifts Shop Dropdown */}
            <div className="relative" onMouseEnter={() => setOpenDropdown("gifts")}>
              <button
                type="button"
                onClick={() => setOpenDropdown((cur) => (cur === "gifts" ? null : "gifts"))}
                aria-expanded={openDropdown === "gifts"}
                className={`inline-flex min-h-[44px] items-center gap-1 text-[12px] font-medium uppercase tracking-[0.14em] transition-colors border-b ${
                  location.pathname.startsWith("/gifts") || location.pathname.includes("wedding")
                    ? "border-[#B89B72] text-[#222222]"
                    : "border-transparent text-[#6E6A64] hover:text-[#222222]"
                }`}
              >
                The Gifts Shop
                <ChevronDown className="h-3.5 w-3.5 text-[#B89B72]" />
              </button>

              {openDropdown === "gifts" && (
                <div className="absolute left-0 top-full pt-2 w-72 z-50">
                  <div className="border border-[#E8E1D7] bg-white p-4 shadow-xl">
                    <Link
                      to="/gifts"
                      className="flex min-h-[44px] items-center pb-2 mb-2 border-b border-[#F0EAE0] text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B89B72] hover:text-[#222222]"
                    >
                      Explore The Gifts Atelier →
                    </Link>
                    <ul className="space-y-0.5">
                      {GIFTS_DROPDOWN.map((item) => (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            className="flex min-h-[44px] items-center px-2.5 text-[13px] text-[#222222] transition-colors hover:bg-[#F8F5F0] hover:text-[#B89B72]"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            <NavLink
              to="/about"
              className={({ isActive }: { isActive: boolean }) =>
                `inline-flex min-h-[44px] items-center text-[12px] font-medium uppercase tracking-[0.14em] transition-colors border-b ${
                  isActive || location.pathname === "/craftsmanship"
                    ? "border-[#B89B72] text-[#222222]"
                    : "border-transparent text-[#6E6A64] hover:text-[#222222]"
                }`
              }
            >
              About Us
            </NavLink>

            <NavLink
              to="/contact"
              className={({ isActive }: { isActive: boolean }) =>
                `inline-flex min-h-[44px] items-center text-[12px] font-medium uppercase tracking-[0.14em] transition-colors border-b ${
                  isActive
                    ? "border-[#B89B72] text-[#222222]"
                    : "border-transparent text-[#6E6A64] hover:text-[#222222]"
                }`
              }
            >
              Contact Us
            </NavLink>
          </nav>

          {/* Right Utility Icons: Search + Bag on compact mobile, Account shown sm+ & inside Mobile Drawer */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 justify-self-end">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search Citrine Marbles"
              className="grid h-11 w-11 place-items-center text-[#222222] transition-colors hover:bg-[#F8F5F0]"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <Link
              to={session?.user ? "/account" : "/auth"}
              aria-label={session?.user ? "My account" : "Sign in"}
              className="hidden sm:grid h-11 w-11 place-items-center text-[#222222] transition-colors hover:bg-[#F8F5F0]"
            >
              <UserRound className="h-[18px] w-[18px]" />
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open shopping and inquiry bag"
              className="relative grid h-11 w-11 place-items-center text-[#222222] transition-colors hover:bg-[#F8F5F0]"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {totalCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B89B72] px-1 text-[10px] font-semibold text-white">
                  {totalCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Height Slide-Out Mobile Navigation Drawer (< lg) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex bg-[#222222]/35 backdrop-blur-[2px] lg:hidden"
            onClick={() => setMenuOpen(false)}
          >
            <motion.nav
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="flex h-[100dvh] w-full max-w-[100vw] sm:max-w-[360px] flex-col bg-[#FFFFFF] shadow-2xl"
              onClick={(event) => event.stopPropagation()}
              aria-label="Mobile navigation drawer"
            >
              <div className="flex items-center justify-between border-b border-[#ECE6DD] px-5 py-4">
                <BrandLogo compactMobile />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="grid h-11 w-11 place-items-center border border-[#E8E1D7] text-[#222222] hover:bg-[#F8F5F0]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1">
                <Link
                  to="/"
                  className="flex min-h-[48px] items-center text-sm font-medium uppercase tracking-[0.14em] text-[#222222] border-b border-[#F2ECE2]"
                >
                  Home
                </Link>

                {/* Shop All Accordion */}
                <div className="border-b border-[#F2ECE2]">
                  <button
                    type="button"
                    onClick={() => setMobileSubmenu((cur) => (cur === "shop" ? null : "shop"))}
                    aria-expanded={mobileSubmenu === "shop"}
                    className="flex min-h-[48px] w-full items-center justify-between text-sm font-medium uppercase tracking-[0.14em] text-[#222222]"
                  >
                    <span>Shop All</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#B89B72] transition-transform ${
                        mobileSubmenu === "shop" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {mobileSubmenu === "shop" && (
                    <div className="mb-3 space-y-0.5 bg-[#F8F5F0] p-3">
                      <Link
                        to="/shop"
                        className="flex min-h-[44px] items-center px-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#B89B72]"
                      >
                        View All Collections →
                      </Link>
                      {SHOP_ALL_DROPDOWN.map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          className="flex min-h-[44px] items-center px-2 text-sm text-[#6E6A64] hover:text-[#222222]"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to="/best-sellers"
                  className="flex min-h-[48px] items-center text-sm font-medium uppercase tracking-[0.14em] text-[#222222] border-b border-[#F2ECE2]"
                >
                  Best Sellers
                </Link>

                {/* The Gifts Shop Accordion */}
                <div className="border-b border-[#F2ECE2]">
                  <button
                    type="button"
                    onClick={() => setMobileSubmenu((cur) => (cur === "gifts" ? null : "gifts"))}
                    aria-expanded={mobileSubmenu === "gifts"}
                    className="flex min-h-[48px] w-full items-center justify-between text-sm font-medium uppercase tracking-[0.14em] text-[#222222]"
                  >
                    <span>The Gifts Shop</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#B89B72] transition-transform ${
                        mobileSubmenu === "gifts" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {mobileSubmenu === "gifts" && (
                    <div className="mb-3 space-y-0.5 bg-[#F8F5F0] p-3">
                      {GIFTS_DROPDOWN.map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          className="flex min-h-[44px] items-center px-2 text-sm text-[#6E6A64] hover:text-[#222222]"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to="/about"
                  className="flex min-h-[48px] items-center text-sm font-medium uppercase tracking-[0.14em] text-[#222222] border-b border-[#F2ECE2]"
                >
                  About Us
                </Link>
                <Link
                  to="/contact"
                  className="flex min-h-[48px] items-center text-sm font-medium uppercase tracking-[0.14em] text-[#222222] border-b border-[#F2ECE2]"
                >
                  Contact Us
                </Link>
              </div>

              {/* Account / Concierge footer inside Mobile Drawer */}
              <div className="border-t border-[#ECE6DD] bg-[#F8F5F0] p-5 space-y-2.5">
                <Link
                  to={session?.user ? "/account" : "/auth"}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#D9D0C3] bg-white px-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#222222]"
                >
                  <UserRound className="h-4 w-4 text-[#B89B72]" />
                  {session?.user ? "My Account & Orders" : "Sign In / Create Account"}
                </Link>
                {session?.user && (
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex min-h-[44px] w-full items-center justify-center text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]"
                  >
                    Sign Out
                  </button>
                )}
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="w-full max-w-full">{children}</main>

      {/* 3. Live Search Bar Modal (100% Width on Mobile) */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[75] flex items-start justify-center bg-[#222222]/40 p-0 sm:p-4 sm:pt-16 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-[100vw] sm:max-w-2xl min-h-[100dvh] sm:min-h-0 max-h-[100dvh] sm:max-h-[85vh] overflow-y-auto border border-[#E8E1D7] bg-white p-5 sm:p-6 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center gap-3 border-b border-[#E8E1D7] pb-3">
                <Search className="h-5 w-5 shrink-0 text-[#B89B72]" />
                <input
                  type="search"
                  autoFocus
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && searchTerm.trim()) {
                      navigate(`/shop?q=${encodeURIComponent(searchTerm.trim())}`);
                      setSearchOpen(false);
                    }
                  }}
                  placeholder="Search marble bowls, wash basins, urlis..."
                  className="min-h-[44px] flex-1 bg-transparent text-sm text-[#222222] outline-none placeholder:text-[#6E6A64]"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="grid h-11 w-11 shrink-0 place-items-center text-[#6E6A64] hover:text-[#222222]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6E6A64]">
                  {searchTerm.trim() ? "Matching Creations" : "Popular Searches"}
                </p>
                {searchResults.length > 0 ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {searchResults.map((item) => (
                      <Link
                        key={item.id}
                        to={`/product/${item.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex min-h-[64px] items-center gap-3 border border-[#F0EAE0] p-2.5 transition-colors hover:border-[#B89B72] hover:bg-[#F8F5F0]"
                      >
                        <img
                          src={item.primaryImage}
                          alt={item.name}
                          className="h-14 w-14 shrink-0 object-cover bg-[#F8F5F0]"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-display text-lg text-[#222222]">{item.name}</p>
                          <p className="text-xs text-[#6E6A64]">
                            {formatInr(item.salePriceInr)} · {item.stoneColor}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-[#6E6A64]">
                    No exact match found.{" "}
                    <Link
                      to={`/shop?q=${encodeURIComponent(searchTerm.trim())}`}
                      className="inline-flex min-h-[44px] items-center font-medium text-[#B89B72] underline"
                    >
                      Search full catalog
                    </Link>
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. Sleek Slide-Out Shopping / Inquiry Drawer (100% Width on Mobile) */}
      <AnimatePresence>
        {bagOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex justify-end bg-[#222222]/35 backdrop-blur-[2px]"
            onClick={closeDrawer}
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="flex h-[100dvh] w-full max-w-[100vw] sm:max-w-md flex-col bg-[#FFFFFF] shadow-2xl"
              onClick={(event) => event.stopPropagation()}
              aria-label="Shopping and inquiry bag"
            >
              <div className="flex items-center justify-between border-b border-[#ECE6DD] px-5 py-4 sm:px-6 sm:py-5">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B89B72]">
                    Citrine Marbles Bag
                  </p>
                  <h2 className="mt-0.5 font-display text-2xl text-[#222222]">
                    Your Selection ({bagItems.reduce((sum, item) => sum + item.quantity, 0)})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close bag drawer"
                  className="grid h-11 w-11 place-items-center border border-[#E8E1D7] text-[#222222] hover:bg-[#F8F5F0]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
                {bagItems.length === 0 ? (
                  <div className="py-14 text-center">
                    <ShoppingBag className="mx-auto h-10 w-10 text-[#B89B72]" />
                    <h3 className="mt-4 font-display text-2xl text-[#222222]">
                      Your boutique bag is empty
                    </h3>
                    <p className="mx-auto mt-2 max-w-xs text-sm text-[#6E6A64]">
                      Explore handcrafted bowls, carved marble basins, or bespoke wedding hampers.
                    </p>
                    <Link
                      to="/shop"
                      onClick={closeDrawer}
                      className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#B89B72] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A6885E]"
                    >
                      Explore Collection
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bagItems.map((item) => (
                      <article
                        key={item.id}
                        className="flex gap-3.5 border border-[#F0EAE0] bg-[#FAF8F4] p-3"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-24 w-20 shrink-0 object-cover bg-white"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/product/${item.productSlug}`}
                            onClick={closeDrawer}
                            className="font-display text-lg leading-tight text-[#222222] hover:text-[#B89B72]"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#6E6A64]">{item.variantLabel}</p>
                          <p className="mt-1.5 text-sm font-semibold text-[#222222]">
                            {formatInr(item.unitPriceInr * item.quantity)}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#E2DAD0] bg-white">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, -1)}
                                aria-label="Decrease quantity"
                                className="grid h-11 w-11 place-items-center text-[#222222] hover:bg-[#F8F5F0]"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-8 text-center text-xs font-medium">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, 1)}
                                aria-label="Increase quantity"
                                className="grid h-11 w-11 place-items-center text-[#222222] hover:bg-[#F8F5F0]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.name}`}
                              className="grid h-11 w-11 place-items-center text-[#6E6A64] hover:text-[#a64639]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              {bagItems.length > 0 && (
                <div className="border-t border-[#ECE6DD] bg-[#F8F5F0] px-5 py-4 sm:px-6 sm:py-5 space-y-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#6E6A64]">Estimated Subtotal (INR)</span>
                    <strong className="text-lg font-semibold text-[#222222]">
                      {formatInr(subtotalInr)}
                    </strong>
                  </div>
                  <p className="text-[11px] leading-5 text-[#6E6A64]">
                    Protected by our 100% Breakage-Free Delivery Guarantee in custom wooden crates.
                  </p>
                  <div className="grid gap-2.5 pt-1">
                    <a
                      href={bagWhatsappHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#B89B72] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#A6885E]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Order / Confirm via WhatsApp
                    </a>
                    <Link
                      to={session?.user ? "/cart" : "/auth"}
                      onClick={closeDrawer}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 border border-[#222222] bg-white px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#222222] transition-colors hover:bg-[#222222] hover:text-white"
                    >
                      {session?.user ? "Proceed to Full Checkout" : "Sign In for Saved Order"}
                    </Link>
                  </div>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. Clean Light-Beige Footer (#F3EFEA) — Stacked Mobile Columns & Full-Width Newsletter */}
      <footer className="light-footer">
        <div className="site-container grid grid-cols-1 gap-8 py-12 md:grid-cols-2 lg:grid-cols-[1.45fr_0.85fr_0.95fr_1.05fr] md:py-14 md:gap-10">
          {/* Newsletter Column */}
          <div>
            <BrandLogo />
            <p className="mt-4 max-w-sm text-sm leading-7 text-[#6E6A64]">
              Handcrafted Indian stone artistry from Udaipur, Rajasthan. Authentic marble decor, sculpted wash basins, and bespoke wedding gifting curated for bright modern homes.
            </p>
            <div className="mt-6 max-w-md">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#222222] mb-2.5">
                Join our inner circle for new launches &amp; private previews
              </p>
              <NewsletterForm />
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <p className="footer-heading">Quick Links</p>
            <div className="mt-3 flex flex-col footer-links">
              <Link to="/" className="inline-flex min-h-[44px] items-center">Home</Link>
              <Link to="/shop" className="inline-flex min-h-[44px] items-center">Shop All</Link>
              <Link to="/best-sellers" className="inline-flex min-h-[44px] items-center">Best Sellers</Link>
              <Link to="/gifts" className="inline-flex min-h-[44px] items-center">The Gifts Shop</Link>
              <Link to="/about" className="inline-flex min-h-[44px] items-center">About Us</Link>
              <Link to="/craftsmanship" className="inline-flex min-h-[44px] items-center">Craftsmanship</Link>
            </div>
          </div>

          {/* Customer Care & Policies */}
          <div>
            <p className="footer-heading">Customer Care &amp; Policies</p>
            <div className="mt-3 flex flex-col footer-links">
              <Link to="/shipping-returns" className="inline-flex min-h-[44px] items-center">Breakage-Free Guarantee</Link>
              <Link to="/shipping-returns" className="inline-flex min-h-[44px] items-center">Shipping Policy</Link>
              <Link to="/care-guide" className="inline-flex min-h-[44px] items-center">Returns &amp; Stone Care</Link>
              <Link to="/privacy" className="inline-flex min-h-[44px] items-center">Privacy Policy</Link>
              <Link to="/faq" className="inline-flex min-h-[44px] items-center">FAQs</Link>
              <button type="button" onClick={openPreferences} className="inline-flex min-h-[44px] items-center text-left">
                Privacy Preferences
              </button>
              {session?.user && <Link to="/admin" className="inline-flex min-h-[44px] items-center">Admin Studio</Link>}
            </div>
          </div>

          {/* Contact & Social */}
          <div>
            <p className="footer-heading">Contact Us</p>
            <div className="mt-3 flex flex-col footer-links">
              <span className="inline-flex min-h-[44px] items-center">{brandAddress}</span>
              {contactPhone && (
                <a href={`tel:${contactPhone}`} className="inline-flex min-h-[44px] items-center">
                  {contactPhone}
                </a>
              )}
              <a href={`mailto:${contactEmail}`} className="inline-flex min-h-[44px] items-center break-all">
                {contactEmail}
              </a>
              <a
                href={conciergeFloatHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-[#B89B72] font-medium"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                WhatsApp Concierge
              </a>
            </div>
            <div className="mt-3 flex items-center gap-3">
              {settings.instagram_url?.startsWith("https://") && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Citrine Marbles Instagram"
                  className="grid h-11 w-11 place-items-center border border-[#D9D0C3] bg-white text-[#222222] transition-colors hover:border-[#B89B72] hover:text-[#B89B72]"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.8" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              )}
              {settings.facebook_url?.startsWith("https://") && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Citrine Marbles Facebook"
                  className="grid h-11 w-11 place-items-center border border-[#D9D0C3] bg-white text-[#222222] transition-colors hover:border-[#B89B72] hover:text-[#B89B72]"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.8" aria-hidden="true">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-[#E5DDD1]">
          <div className="site-container flex flex-col gap-2 py-5 text-xs text-[#6E6A64] sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getUTCFullYear()} Citrine Marbles. Handcrafted in Udaipur, India.</span>
            <span>100% Breakage-Free Wooden Crate Delivery Guarantee</span>
          </div>
        </div>
      </footer>

      {/* Light Luxury WhatsApp Concierge Pill (44px+ touch target) */}
      <a
        href={conciergeFloatHref}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with Citrine Marbles on WhatsApp"
        className="group fixed bottom-4 right-4 z-40 inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-[#B89B72]/50 bg-white px-3.5 sm:px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#222222] shadow-lg transition-all hover:-translate-y-0.5 hover:border-[#B89B72] hover:bg-[#B89B72] hover:text-white"
      >
        <MessageCircle className="h-5 w-5 sm:h-4 sm:w-4 text-[#B89B72] group-hover:text-white" />
        <span className="hidden sm:inline">Concierge</span>
      </a>
    </div>
  );
}
