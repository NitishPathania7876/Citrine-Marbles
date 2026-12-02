import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Award,
  Box,
  Crown,
  Download,
  Eye,
  Gem,
  Gift,
  MessageCircle,
  Quote,
  Sparkles,
  Truck
} from "lucide-react";
import { toast } from "sonner";
import { useCurrency } from "@/components/store/CurrencyProvider";
import { TiltMarbleCard } from "@/components/store/CinematicMotion";
import { ScrollReveal } from "@/components/store/ShowroomSections";
import { StoneSpecModal, StoneTexturePreview } from "@/components/store/StoneSpecModal";
import type { ProductSummary } from "@/lib/storefront";
import {
  ARCHITECTURAL_STONES,
  ATELIER_TABS,
  CRAFT_PILLARS,
  ROYAL_GIFTING_COLLECTION,
  buildWhatsAppHref,
  inferStoneMeta,
  type AtelierCategoryTab,
  type StoneShowcaseItem
} from "@/lib/stone-catalog";

export function ProductsAtelierSection({
  products,
  title = "Architectural Stone & Bespoke Creations",
  eyebrow = "Museum-Grade Collection",
  id = "stone-gallery",
  maxAllItems = 8
}: {
  products: ProductSummary[];
  title?: string;
  eyebrow?: string;
  id?: string;
  maxAllItems?: number;
}) {
  const [activeTab, setActiveTab] = useState<AtelierCategoryTab>("All");
  const [inspectedItem, setInspectedItem] = useState<StoneShowcaseItem | null>(null);
  const { format, settings } = useCurrency();

  const allItems = useMemo(() => {
    const liveItems = products.map(inferStoneMeta);
    return [...ARCHITECTURAL_STONES, ...liveItems];
  }, [products]);

  const filteredItems = useMemo(() => {
    if (activeTab === "All") {
      const slabs = ARCHITECTURAL_STONES.slice(0, 4);
      const objects = products.slice(0, 4).map(inferStoneMeta);
      const inlay = ARCHITECTURAL_STONES.filter(
        (item) => item.atelierTab === "Bespoke Inlay & Temple Art"
      );
      const merged = [...slabs, ...objects, ...inlay];
      return merged.slice(0, maxAllItems);
    }
    return allItems.filter((item) => item.atelierTab === activeTab);
  }, [activeTab, allItems, maxAllItems, products]);

  return (
    <section
      id={id}
      className="bg-[#F8F6F2] py-16 md:py-24 scroll-mt-24"
    >
      <div className="site-container">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-6 border-b border-[#C8A45D]/30 pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#C8A45D]">
                {eyebrow}
              </p>
              <h2 className="mt-3 max-w-3xl font-display text-4xl leading-[1.02] text-[#121212] md:text-5xl">
                {title}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-[#5E584F]">
              Curated like museum objects on Warm Alabaster. Filter across architectural slabs,
              exotic onyx, carved handicrafts, and Parchin Kari temple art, or inspect any stone for
              origin, finishes, and WhatsApp pricing.
            </p>
          </div>
        </ScrollReveal>

        <div
          className="mt-8 flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filter Architectural Stone & Bespoke Creations"
        >
          {ATELIER_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab)}
                className={`relative border px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 ${
                  isActive
                    ? "border-[#121212] text-[#C8A45D]"
                    : "border-[#C8A45D]/35 bg-white text-[#4A433B] hover:border-[#C8A45D] hover:text-[#121212]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="atelier-products-tab"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 bg-[#121212]"
                  />
                )}
                <span className="relative z-[1]">{tab}</span>
              </button>
            );
          })}
        </div>

        <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => {
              const whatsappHref = buildWhatsAppHref(
                settings,
                `Hello Citrine Marbles, please share pricing and details for ${item.name} (${item.atelierTab}).`
              );
              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: -8 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full"
                >
                  <TiltMarbleCard
                    cursorLabel="View"
                    className="atelier-product-card luxury-stone-card group relative flex h-full flex-col border border-[#C8A45D]/30 bg-white"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-[#ECE6DC]">
                      <div className="atelier-card-zoom h-full w-full">
                        <StoneTexturePreview item={item} finish={item.defaultFinish} />
                      </div>

                      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <span className="border border-[#C8A45D]/55 bg-[#121212]/88 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8A45D] backdrop-blur-sm">
                          {item.family}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setInspectedItem(item)}
                        className="absolute right-3 top-3 z-[3] inline-flex h-9 w-9 items-center justify-center border border-white/40 bg-[#121212]/75 text-white backdrop-blur-sm transition-colors hover:border-[#C8A45D] hover:text-[#C8A45D]"
                        aria-label={`Inspect specifications for ${item.name}`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      <div className="luxury-card-quickbar">
                        <button
                          type="button"
                          onClick={() => setInspectedItem(item)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#C8A45D] px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#121212] transition-colors hover:bg-[#d5b26c]"
                        >
                          Request Price / View Details
                        </button>
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Inquire on WhatsApp about ${item.name}`}
                            className="inline-flex items-center justify-center border border-white/25 bg-[#121212]/90 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#C8A45D] transition-colors hover:border-[#C8A45D]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setInspectedItem(item)}
                      className="flex flex-1 flex-col justify-between p-5 text-left"
                    >
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8B7355]">
                          {item.origin}
                        </p>
                        <h3 className="mt-1.5 font-display text-2xl leading-tight text-[#121212] transition-colors group-hover:text-[#8B7355]">
                          {item.name}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#5E584F]">
                          {item.subtitle}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-[#C8A45D]/20 pt-3">
                        <span className="text-xs font-semibold text-[#121212]">
                          {format(item.priceHintCents)}{" "}
                          <span className="font-normal text-[#7A7267]">{item.isLiveProduct ? "" : "/ sq. ft."}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C8A45D]">
                          Specs <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </button>
                  </TiltMarbleCard>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>

      <StoneSpecModal
        item={inspectedItem}
        open={Boolean(inspectedItem)}
        onOpenChange={(open) => {
          if (!open) setInspectedItem(null);
        }}
      />
    </section>
  );
}

const GIFTING_BADGES = [
  { icon: Sparkles, label: "Custom Monogram Engraving" },
  { icon: Box, label: "Luxury Velvet/Wooden Gift Packaging" },
  { icon: Crown, label: "Bulk Wedding & Corporate Orders" },
  { icon: Truck, label: "Pan-India Safe Delivery" }
];

export function RoyalGiftingSection() {
  const [selectedGiftIndex, setSelectedGiftIndex] = useState(0);
  const [inspectedGift, setInspectedGift] = useState<StoneShowcaseItem | null>(null);
  const { settings } = useCurrency();
  const activeGift = ROYAL_GIFTING_COLLECTION[selectedGiftIndex] ?? ROYAL_GIFTING_COLLECTION[0];

  const downloadLookbook = () => {
    const lines = [
      "CITRINE MARBLES — ROYAL BESPOKE GIFTING ATELIER LOOKBOOK",
      `Studio: ${settings.address || "Udaipur, Rajasthan"}`,
      settings.contact_email ? `Email: ${settings.contact_email}` : "",
      settings.contact_phone ? `Phone: ${settings.contact_phone}` : "",
      "",
      "CURATED GIFTING EDITIONS:",
      ...ROYAL_GIFTING_COLLECTION.map(
        (item, index) =>
          `${index + 1}. ${item.name} (${item.category})\n   Material: ${item.material} | Finish: ${item.finish}\n   Order Format: ${item.moq}\n   Note: ${item.description}`
      ),
      "",
      "BESPOKE SERVICES:",
      "- Custom Monogram Engraving (Brushed Brass / Gold Foil / CNC Crest)",
      "- Luxury Velvet & Handcrafted Wooden Presentation Boxes",
      "- Dedicated Concierge for Bulk Wedding Trousseau & Corporate Hampers",
      "- Foam-Cushioned Pan-India & Worldwide Safe Dispatch"
    ].filter(Boolean);

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "citrine-marbles-royal-gifting-lookbook.txt";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success("Citrine Marbles Royal Gifting Lookbook downloaded.");
  };

  const whatsappBulkHref = buildWhatsAppHref(
    settings,
    `Hello Citrine Marbles, I would like a bulk wedding/corporate gifting quote for ${activeGift.name} and custom packaging options.`
  );

  return (
    <section
      id="royal-gifting"
      className="relative overflow-hidden border-y border-[#C8A45D]/30 bg-[#121212] py-16 text-[#F8F6F2] md:py-24 scroll-mt-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(200,164,93,0.14),transparent_48%)]"
      />
      <div className="site-container relative z-[1]">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-6 border-b border-[#C8A45D]/25 pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C8A45D]">
                <Gift className="h-3.5 w-3.5" />
                Royal Bespoke Gifting Atelier
              </p>
              <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.02] text-[#F8F6F2] md:text-5xl">
                Heirloom marble gifts for{" "}
                <span className="gold-shimmer-text">royal weddings &amp; milestones.</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-white/70">
              Handcrafted in Udaipur with custom monogram engraving, velvet &amp; wooden presentation
              trunks, and dedicated logistics for intimate celebrations and large corporate hampers.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch">
          {/* Left Featured Split Showcase */}
          <ScrollReveal direction="left">
            <div
              data-cursor="Explore"
              className="flex h-full flex-col justify-between border border-[#C8A45D]/40 bg-[#181715] p-6 md:p-8"
            >
              <div className="grid gap-6 md:grid-cols-[0.95fr_1.05fr] md:items-center">
                <div className="relative aspect-[4/5] overflow-hidden border border-[#C8A45D]/35 bg-[#121212]">
                  <img
                    src={activeGift.image}
                    alt={activeGift.name}
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 border border-[#C8A45D]/60 bg-[#121212]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C8A45D]">
                    {activeGift.highlight}
                  </span>
                </div>

                <div className="flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A45D]">
                      {activeGift.category}
                    </p>
                    <h3 className="mt-2 font-display text-3xl leading-tight text-white">
                      {activeGift.name}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-white/70">{activeGift.description}</p>
                    <dl className="mt-5 space-y-2 border-y border-white/10 py-4 text-xs">
                      <div className="flex justify-between gap-4">
                        <dt className="uppercase tracking-wider text-white/45">Materiality</dt>
                        <dd className="text-right font-medium text-white">{activeGift.material}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="uppercase tracking-wider text-white/45">Finish</dt>
                        <dd className="text-right font-medium text-[#C8A45D]">{activeGift.finish}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="uppercase tracking-wider text-white/45">Edition Size</dt>
                        <dd className="text-right font-medium text-white">{activeGift.moq}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setInspectedGift(activeGift.stoneSpec)}
                      className="inline-flex items-center gap-2 border border-[#C8A45D] bg-[#C8A45D] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#121212] transition-colors hover:bg-[#d5b26c]"
                    >
                      Inspect Specs <Eye className="h-3.5 w-3.5" />
                    </button>
                    <Link
                      to="/category/wedding-event-gifts"
                      className="inline-flex items-center gap-2 border border-white/25 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:border-[#C8A45D] hover:text-[#C8A45D]"
                    >
                      Shop Gift Catalog <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Animated Customization Badges */}
              <div className="mt-8 grid grid-cols-1 gap-2.5 border-t border-white/10 pt-6 sm:grid-cols-2">
                {GIFTING_BADGES.map(({ icon: Icon, label }, idx) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className="flex items-center gap-3 border border-[#C8A45D]/25 bg-[#121212]/70 px-3.5 py-2.5"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#C8A45D]" />
                    <span className="text-xs font-medium text-white/90">{label}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </ScrollReveal>

          {/* Right Curated Selector List + Lookbook / Bulk CTA */}
          <ScrollReveal direction="right" delayMs={80}>
            <div className="flex h-full flex-col justify-between gap-6">
              <div className="grid gap-3">
                {ROYAL_GIFTING_COLLECTION.map((item, index) => {
                  const active = index === selectedGiftIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedGiftIndex(index)}
                      className={`flex items-center justify-between gap-4 border p-4 text-left transition-all duration-300 ${
                        active
                          ? "border-[#C8A45D] bg-[#1F1D1A] shadow-[0_12px_30px_-16px_rgba(200,164,93,0.45)]"
                          : "border-white/15 bg-[#171614] hover:border-[#C8A45D]/60"
                      }`}
                    >
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D]">
                          0{index + 1} · {item.category}
                        </span>
                        <h3 className="mt-1 font-display text-2xl text-white">{item.name}</h3>
                        <p className="mt-1 text-xs text-white/60">{item.moq}</p>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          active ? "translate-x-1 text-[#C8A45D]" : "text-white/40"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-3 border border-[#C8A45D]/40 bg-[#1B1916] p-5 sm:flex-row">
                <button
                  type="button"
                  onClick={downloadLookbook}
                  className="inline-flex flex-1 items-center justify-center gap-2 border border-[#C8A45D] bg-[#C8A45D] px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#121212] transition-colors hover:bg-[#d5b26c]"
                >
                  <Download className="h-4 w-4" />
                  Download Gifting Lookbook
                </button>
                {whatsappBulkHref ? (
                  <a
                    href={whatsappBulkHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 border border-[#C8A45D]/60 bg-transparent px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#C8A45D] transition-colors hover:bg-[#C8A45D]/15"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Request Bulk Quote
                  </a>
                ) : (
                  <Link
                    to={`/contact?subject=${encodeURIComponent("Bulk Wedding & Corporate Gifting Quote")}`}
                    className="inline-flex flex-1 items-center justify-center gap-2 border border-[#C8A45D]/60 bg-transparent px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#C8A45D] transition-colors hover:bg-[#C8A45D]/15"
                  >
                    Request Bulk Quote <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>

      <StoneSpecModal
        item={inspectedGift}
        open={Boolean(inspectedGift)}
        onOpenChange={(open) => {
          if (!open) setInspectedGift(null);
        }}
      />
    </section>
  );
}

const HERITAGE_COUNTERS = [
  { target: 15, suffix: "+", label: "Years of Craftsmanship" },
  { target: 240, suffix: "+", label: "Bespoke Weddings Served" },
  { target: 120, suffix: "+", label: "Stone Varieties" },
  { target: 850, suffix: "+", label: "Architectural Projects" }
];

function HeritageMetricValue({ target, suffix, active }: { target: number; suffix: string; active: boolean }) {
  const [val, setVal] = useState(target);
  const ranRef = useRef(false);

  useEffect(() => {
    if (!active || ranRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(target);
      ranRef.current = true;
      return;
    }
    ranRef.current = true;
    const start = performance.now();
    const duration = 1150;
    let raf = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.max(1, Math.round(eased * target)));
      if (progress < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        setVal(target);
      }
    };
    setVal(0);
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [active, target]);

  return (
    <span className="font-display text-3xl text-[#121212] md:text-4xl">
      {val}
      <span className="text-[#C8A45D]">{suffix}</span>
    </span>
  );
}

export function HeritageCraftsmanshipSection({
  heading,
  body,
  storyImage
}: {
  heading?: string;
  body?: string;
  storyImage?: string;
}) {
  const parallaxRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const [countersActive, setCountersActive] = useState(false);

  const { scrollYProgress } = useScroll({
    target: parallaxRef,
    offset: ["start end", "end start"]
  });
  const primaryImageY = useTransform(scrollYProgress, [0, 1], [-24, 24]);
  const secondaryImageY = useTransform(scrollYProgress, [0, 1], [30, -30]);

  useEffect(() => {
    const node = counterRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCountersActive(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="heritage-atelier"
      className="bg-[#F8F6F2] py-16 md:py-24 scroll-mt-24"
    >
      <div className="site-container">
        {/* Two-part asymmetrical editorial layout with staggered parallax imagery */}
        <div
          ref={parallaxRef}
          className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center"
        >
          <div className="relative grid grid-cols-12 items-center gap-4">
            <motion.div
              style={{ y: primaryImageY }}
              className="col-span-8 overflow-hidden border border-[#C8A45D]/35 bg-[#EAE4DA]"
            >
              <img
                src={storyImage || "/assets/slots/about.craftsmanship.jpg"}
                alt="Master Udaipur artisan hand-carving natural marble block"
                className="aspect-[4/5] w-full object-cover"
              />
            </motion.div>
            <motion.div
              style={{ y: secondaryImageY }}
              className="col-span-6 -ml-14 mt-16 overflow-hidden border-2 border-[#C8A45D]/60 bg-[#121212] p-1.5 shadow-2xl"
            >
              <img
                src="/assets/slots/home.hero.jpg"
                alt="CNC precision-finished and mirror-polished marble gallery installation"
                className="aspect-square w-full object-cover"
              />
              <p className="bg-[#121212] px-2.5 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C8A45D]">
                CNC Precision · Hand Mirror Polish
              </p>
            </motion.div>
          </div>

          <ScrollReveal direction="right">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#C8A45D]">
                About Us &amp; Craftsmanship
              </p>
              <h2 className="mt-3 font-display text-4xl leading-[1.02] text-[#121212] md:text-5xl">
                {heading || "Heritage Meets Precision Engineering."}
              </h2>
              <p className="mt-5 text-sm leading-7 text-[#5E584F] md:text-base">
                {body ||
                  "Rooted in Udaipur, Rajasthan, Citrine Marbles unites 15+ years of Mewar stone artistry with modern multi-axis CNC precision—transforming raw quarry blocks from Makrana, Kishangarh, and Carrara into enduring architecture and heirloom objects."}
              </p>

              {/* Founder / Brand Pull-Quote */}
              <blockquote className="mt-7 border-l-2 border-[#C8A45D] bg-white p-6 shadow-sm">
                <Quote className="h-5 w-5 text-[#C8A45D]" />
                <p className="mt-3 font-display text-2xl italic leading-snug text-[#121212]">
                  “True stone luxury is measured not in seasons, but in generations—where Udaipur’s
                  living hand-craft meets architectural tolerance.”
                </p>
                <footer className="mt-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B7355]">
                  <Award className="h-3.5 w-3.5 text-[#C8A45D]" />
                  Citrine Marbles Founder’s Note · Udaipur Atelier
                </footer>
              </blockquote>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 border border-[#121212] bg-[#121212] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#C8A45D] transition-colors hover:bg-[#C8A45D] hover:text-[#121212]"
                >
                  Our Story <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/craftsmanship"
                  className="inline-flex items-center gap-2 border border-[#C8A45D]/60 bg-white px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#121212] transition-colors hover:border-[#121212]"
                >
                  Explore Craftsmanship <Gem className="h-4 w-4 text-[#C8A45D]" />
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* 4-Pillar Craftsmanship Timeline */}
        <div className="mt-16 border-t border-[#C8A45D]/25 pt-14">
          <ScrollReveal>
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#C8A45D]">
                  Four Pillars of Mastery
                </p>
                <h3 className="mt-2 font-display text-3xl text-[#121212] md:text-4xl">
                  From quarry extraction to white-glove installation.
                </h3>
              </div>
              <span className="text-xs uppercase tracking-[0.18em] text-[#7A7267]">
                4-Stage Quality Protocol
              </span>
            </div>
          </ScrollReveal>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CRAFT_PILLARS.map((pillar, idx) => (
              <ScrollReveal key={pillar.step} delayMs={idx * 85}>
                <article className="group flex h-full flex-col justify-between border border-[#C8A45D]/30 bg-white p-6 transition-all duration-300 hover:border-[#C8A45D] hover:shadow-[0_18px_36px_-18px_rgba(200,164,93,0.45)]">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#C8A45D]/20 pb-3">
                      <span className="font-display text-3xl text-[#C8A45D]">{pillar.step}</span>
                      <span className="h-2 w-2 rotate-45 bg-[#C8A45D] transition-transform duration-300 group-hover:scale-125" />
                    </div>
                    <h4 className="mt-5 font-display text-2xl leading-tight text-[#121212]">
                      {pillar.title}
                    </h4>
                    <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8B7355]">
                      {pillar.subtitle}
                    </p>
                    <p className="mt-3 text-xs leading-6 text-[#5E584F]">{pillar.description}</p>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </div>

        {/* Animated Counters Row */}
        <div
          ref={counterRef}
          className="mt-12 grid grid-cols-2 gap-px border border-[#C8A45D]/30 bg-[#C8A45D]/25 lg:grid-cols-4"
        >
          {HERITAGE_COUNTERS.map((item) => (
            <div key={item.label} className="bg-white px-5 py-6 text-center md:px-6 md:py-7">
              <HeritageMetricValue
                target={item.target}
                suffix={item.suffix}
                active={countersActive}
              />
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B7355]">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
