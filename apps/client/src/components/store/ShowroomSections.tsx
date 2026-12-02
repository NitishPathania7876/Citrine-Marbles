import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Calculator,
  CalendarDays,
  CheckCircle2,
  Compass,
  Eye,
  Layers,
  MapPin,
  MessageCircle,
  Sparkles,
  X
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCurrency } from "@/components/store/CurrencyProvider";
import { TiltMarbleCard } from "@/components/store/CinematicMotion";
import { StoneSpecModal, StoneTexturePreview } from "@/components/store/StoneSpecModal";
import { sendInquiry, type ProductSummary } from "@/lib/storefront";
import {
  ARCHITECTURAL_STONES,
  ESTIMATE_RATE_BY_FAMILY_CENTS,
  FINISH_MULTIPLIER,
  STONE_FAMILIES,
  buildWhatsAppHref,
  inferStoneMeta,
  type StoneApplication,
  type StoneFamily,
  type StoneFinish,
  type StoneShowcaseItem
} from "@/lib/stone-catalog";

export function ScrollReveal({
  children,
  className = "",
  delayMs = 0,
  direction = "up"
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  direction?: "up" | "left" | "right";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealState, setRevealState] = useState<"idle" | "hidden" | "visible">("idle");

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRevealState("visible");
      return;
    }

    const rect = element.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.92) {
      setRevealState("visible");
      return;
    }

    setRevealState("hidden");
    const observer = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealState("visible");
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const directionClass =
    direction === "left"
      ? "reveal-from-left"
      : direction === "right"
        ? "reveal-from-right"
        : "reveal-from-up";

  const stateClass =
    revealState === "hidden" ? "is-reveal-hidden" : "is-reveal-visible";

  return (
    <div
      ref={ref}
      className={`scroll-reveal ${directionClass} ${stateClass} ${className}`.trim()}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

type MetricSpec = {
  target: number;
  suffix: string;
  label: string;
  detail: string;
};

const LUXURY_METRICS: MetricSpec[] = [
  {
    target: 15,
    suffix: "+",
    label: "Years of Legacy",
    detail: "Udaipur master artisans & curated quarry partnerships"
  },
  {
    target: 120,
    suffix: "+",
    label: "Stone Varieties",
    detail: "Italian marbles, Makrana heritage lots, granite & exotic onyx"
  },
  {
    target: 850,
    suffix: "+",
    label: "Projects Delivered",
    detail: "Private residences, boutique hotels, dining rooms & lobbies"
  },
  {
    target: 28,
    suffix: "+",
    label: "Global Destinations",
    detail: "Crate-engineered fragile logistics across India & worldwide"
  }
];

function AnimatedCounter({ target, suffix, active }: { target: number; suffix: string; active: boolean }) {
  const [value, setValue] = useState(target);
  const animatedRef = useRef(false);

  useEffect(() => {
    if (!active || animatedRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      animatedRef.current = true;
      return;
    }

    animatedRef.current = true;
    const duration = 1200;
    const start = performance.now();
    let frame = 0;

    const step = (now: number) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setValue(Math.max(1, Math.round(eased * target)));
      if (elapsed < 1) {
        frame = window.requestAnimationFrame(step);
      } else {
        setValue(target);
      }
    };

    setValue(0);
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [active, target]);

  return (
    <span className="font-display text-4xl font-normal tracking-tight text-[#F8F6F2] md:text-5xl">
      {value}
      <span className="text-[#C8A45D]">{suffix}</span>
    </span>
  );
}

export function MetricsCounterStrip() {
  const stripRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const node = stripRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActive(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={stripRef}
      aria-label="Citrine Marbles milestones"
      className="border-b border-[#C8A45D]/25 bg-[#121212] text-[#F8F6F2]"
    >
      <div className="site-container grid grid-cols-2 gap-px bg-[#C8A45D]/20 lg:grid-cols-4">
        {LUXURY_METRICS.map((metric) => (
          <div
            key={metric.label}
            className="flex flex-col justify-between bg-[#121212] px-5 py-8 md:px-7 md:py-10"
          >
            <AnimatedCounter target={metric.target} suffix={metric.suffix} active={active} />
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C8A45D]">
                {metric.label}
              </p>
              <p className="mt-1.5 text-xs leading-5 text-white/60">{metric.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function StoneShowroomSection({ products }: { products: ProductSummary[] }) {
  const [activeFamily, setActiveFamily] = useState<StoneFamily>("All");
  const [inspectedItem, setInspectedItem] = useState<StoneShowcaseItem | null>(null);
  const { format, settings } = useCurrency();

  const items = useMemo(() => {
    const liveObjects = products.slice(0, 4).map(inferStoneMeta);
    return [...ARCHITECTURAL_STONES, ...liveObjects];
  }, [products]);

  const filtered = useMemo(() => {
    if (activeFamily === "All") return items.slice(0, 8);
    return items.filter((item) => item.family === activeFamily);
  }, [activeFamily, items]);

  return (
    <section
      id="stone-gallery"
      className="bg-[#F8F6F2] py-16 md:py-24 scroll-mt-24"
    >
      <div className="site-container">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-6 border-b border-[#C8A45D]/25 pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#C8A45D]">
                Architectural Stone Gallery
              </p>
              <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.02] text-[#121212] md:text-5xl">
                Curated slabs &amp; carved objects, inspected like fine art.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-[#5E584F]">
              Filter by stone lineage without leaving the gallery. Hover to inspect surface gloss, or
              click any piece for macro texture zoom, finish options, and WhatsApp pricing.
            </p>
          </div>
        </ScrollReveal>

        <div
          className="mt-8 flex flex-wrap items-center gap-2.5"
          role="tablist"
          aria-label="Filter stones by material category"
        >
          {STONE_FAMILIES.map((family) => {
            const isActive = activeFamily === family;
            return (
              <button
                key={family}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFamily(family)}
                className={`relative border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors duration-300 ${
                  isActive
                    ? "border-[#121212] text-[#C8A45D]"
                    : "border-[#C8A45D]/35 bg-white text-[#4A433B] hover:border-[#C8A45D] hover:text-[#121212]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="stone-filter-active-bg"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 bg-[#121212]"
                  />
                )}
                <span className="relative z-[1]">{family}</span>
              </button>
            );
          })}
        </div>

        <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((item) => {
              const whatsappHref = buildWhatsAppHref(
                settings,
                `Hello Citrine Marbles, please share pricing and slab availability for ${item.name} (${item.family}).`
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
                    className="luxury-stone-card group relative flex h-full flex-col border border-[#C8A45D]/25 bg-white"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-[#ECE6DC]">
                      <div className="luxury-stone-zoom h-full w-full">
                        <StoneTexturePreview item={item} finish={item.defaultFinish} />
                      </div>

                      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <span className="border border-[#C8A45D]/50 bg-[#121212]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C8A45D] backdrop-blur-sm">
                          {item.family}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setInspectedItem(item)}
                        className="absolute right-3 top-3 z-[3] inline-flex h-9 w-9 items-center justify-center border border-white/40 bg-[#121212]/75 text-white backdrop-blur-sm transition-colors hover:border-[#C8A45D] hover:text-[#C8A45D]"
                        aria-label={`Inspect stone specifications for ${item.name}`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      <div className="luxury-card-quickbar">
                        <button
                          type="button"
                          onClick={() => setInspectedItem(item)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#C8A45D] px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#121212] transition-colors hover:bg-[#d5b26c]"
                        >
                          View Slab &amp; Price
                        </button>
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Inquire on WhatsApp about ${item.name}`}
                            className="inline-flex items-center justify-center border border-white/25 bg-[#121212]/90 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C8A45D] transition-colors hover:border-[#C8A45D]"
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
                          View Slab <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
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

const ARCHITECTURAL_SPACES = [
  {
    code: "01",
    title: "Private Residences & Villas",
    location: "Udaipur · New Delhi · Mumbai",
    stone: "Book-matched Statuario Venato & Makrana Albeta",
    summary:
      "Seamless large-format slab flooring, cantilevered stone staircases, and sculptural living-room plinths cut to architectural CAD schedules."
  },
  {
    code: "02",
    title: "Boutique Hospitality & Heritage Palaces",
    location: "Rajasthan · Goa · International",
    stone: "Udaipur Aravali Verde & Honey Citrine Backlit Onyx",
    summary:
      "Illuminated onyx reception monoliths, spa wet-areas in honed serpentinite, and bespoke dining table sets crafted in Udaipur."
  },
  {
    code: "03",
    title: "Culinary Islands & Bespoke Objects",
    location: "Studio Commissions",
    stone: "Calacatta Borghini Gold & Nero Assoluto Leather",
    summary:
      "Heat-tolerant leather-finish counters paired with hand-turned marble serveware, candle pillars, and heirloom gifting editions."
  }
];

export function ArchitecturalProjectsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"]
  });
  const bgY = useTransform(scrollYProgress, [0, 1], [-28, 28]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[#121212] py-16 text-[#F8F6F2] md:py-24"
    >
      <motion.div
        style={{ y: bgY }}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 inset-y-0 opacity-[0.07]"
      >
        <img
          src="/assets/slots/about.craftsmanship.jpg"
          alt=""
          className="h-full w-full object-cover grayscale"
        />
      </motion.div>

      <div className="site-container relative z-[1]">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#C8A45D]">
                Architectural Commissions
              </p>
              <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.02] text-white md:text-5xl">
                From quarry block selection to installed architectural permanence.
              </h2>
            </div>
            <Link
              to="/craftsmanship"
              className="inline-flex items-center gap-2 border-b border-[#C8A45D] pb-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#C8A45D] transition-colors hover:text-white"
            >
              Our Craft Process <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {ARCHITECTURAL_SPACES.map((project, index) => (
            <ScrollReveal key={project.code} delayMs={index * 90}>
              <article
                data-cursor="Explore"
                className="flex h-full flex-col justify-between border border-[#C8A45D]/25 bg-[#1B1A18]/90 p-7 backdrop-blur-sm transition-all duration-300 hover:border-[#C8A45D]/75"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-3xl text-[#C8A45D]">{project.code}</span>
                    <Building2 className="h-5 w-5 text-[#C8A45D]/75" />
                  </div>
                  <h3 className="mt-6 font-display text-2xl text-white md:text-3xl">{project.title}</h3>
                  <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C8A45D]">
                    {project.location}
                  </p>
                  <p className="mt-4 text-sm leading-6 text-white/70">{project.summary}</p>
                </div>
                <div className="mt-6 border-t border-white/10 pt-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
                    Featured Materiality
                  </p>
                  <p className="mt-1 text-xs font-medium text-white/90">{project.stone}</p>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LeadCaptureSection() {
  const { format, settings } = useCurrency();
  const [mode, setMode] = useState<"estimate" | "visit">("estimate");
  const [stoneFamily, setStoneFamily] = useState<Exclude<StoneFamily, "All">>("Italian Marble");
  const [finish, setFinish] = useState<StoneFinish>("Mirror Polish");
  const [application, setApplication] = useState<StoneApplication>("Flooring");
  const [areaSqFt, setAreaSqFt] = useState(450);
  const [visitDate, setVisitDate] = useState("");
  const [visitSlot, setVisitSlot] = useState("11:00 AM – 1:00 PM");
  const [submitting, setSubmitting] = useState(false);

  const safeArea = Math.max(10, Math.min(50000, Number(areaSqFt) || 100));
  const rateCents = Math.round(
    ESTIMATE_RATE_BY_FAMILY_CENTS[stoneFamily] * FINISH_MULTIPLIER[finish]
  );
  const estimatedLowCents = Math.round(safeArea * rateCents * 0.92);
  const estimatedHighCents = Math.round(safeArea * rateCents * 1.12);

  const whatsappEstimateHref = buildWhatsAppHref(
    settings,
    `Hello Citrine Marbles, I calculated an estimate for ${safeArea} sq. ft. of ${stoneFamily} (${finish} finish) for ${application}. Indicative range: ${format(estimatedLowCents)} – ${format(estimatedHighCents)}.`
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const notes = String(formData.get("notes") || "").trim();

    const subject =
      mode === "estimate"
        ? `Project Estimate: ${stoneFamily} (${safeArea} sq. ft., ${finish})`
        : `Showroom Visit Request: ${visitDate || "Flexible Date"} (${visitSlot})`;

    const message =
      mode === "estimate"
        ? `Stone Family: ${stoneFamily}\nFinish: ${finish}\nApplication: ${application}\nEstimated Area: ${safeArea} sq. ft.\nIndicative Estimate Shown: ${format(estimatedLowCents)} – ${format(estimatedHighCents)}\nAdditional Notes: ${notes || "None"}`
        : `Preferred Showroom Visit Date: ${visitDate || "Flexible"}\nPreferred Time Slot: ${visitSlot}\nInterested Stone Family: ${stoneFamily}\nProject Notes: ${notes || "Showroom slab selection & consultation"}`;

    setSubmitting(true);
    try {
      await sendInquiry({ name, email, phone, subject, message });
      event.currentTarget.reset();
      toast.success(
        mode === "estimate"
          ? "Your requirement estimate has been sent to our Udaipur studio."
          : "Your showroom visit request has been scheduled with our concierge."
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit your request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="lead-capture"
      className="border-t border-[#C8A45D]/25 bg-[#F2EFE9] py-16 md:py-24 scroll-mt-24"
    >
      <div className="site-container grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
        <ScrollReveal direction="left">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#C8A45D]">
              Concierge &amp; Specification Desk
            </p>
            <h2 className="mt-3 font-display text-4xl leading-[1.03] text-[#121212] md:text-5xl">
              Estimate Your Requirement / Book Showroom Visit
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#5E584F]">
              Planning a residence, boutique hospitality interior, or bespoke marble commission?
              Use our architectural calculator for an instant studio budget range or reserve a private
              walkthrough in Udaipur.
            </p>

            <div className="mt-7 inline-flex border border-[#C8A45D]/45 bg-white p-1">
              <button
                type="button"
                onClick={() => setMode("estimate")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                  mode === "estimate"
                    ? "bg-[#121212] text-[#C8A45D]"
                    : "text-[#5E584F] hover:text-[#121212]"
                }`}
              >
                <Calculator className="h-3.5 w-3.5" /> Estimate Requirement
              </button>
              <button
                type="button"
                onClick={() => setMode("visit")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                  mode === "visit"
                    ? "bg-[#121212] text-[#C8A45D]"
                    : "text-[#5E584F] hover:text-[#121212]"
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" /> Book Showroom Visit
              </button>
            </div>

            {mode === "estimate" ? (
              <div className="mt-7 border border-[#C8A45D]/40 bg-[#121212] p-6 text-[#F8F6F2] md:p-7">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D]">
                    Live Architectural Estimate
                  </span>
                  <Sparkles className="h-4 w-4 text-[#C8A45D]" />
                </div>
                <p className="mt-3 font-display text-3xl text-white md:text-4xl">
                  {format(estimatedLowCents)} – {format(estimatedHighCents)}
                </p>
                <p className="mt-2 text-xs leading-6 text-white/65">
                  Indicative material budget for <strong className="text-white">{safeArea} sq. ft.</strong> of{" "}
                  <strong className="text-white">{stoneFamily}</strong> ({finish} finish) for{" "}
                  <strong className="text-white">{application}</strong>. Includes standard 8–10% slab
                  nesting allowance; cutting, crating &amp; freight are confirmed per block lot.
                </p>
                {whatsappEstimateHref && (
                  <a
                    href={whatsappEstimateHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex items-center gap-2 border border-[#C8A45D] bg-[#C8A45D] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#121212] transition-colors hover:bg-[#b58f48]"
                  >
                    <MessageCircle className="h-4 w-4" /> Send Estimate on WhatsApp
                  </a>
                )}
              </div>
            ) : (
              <div className="mt-7 border border-[#C8A45D]/40 bg-[#121212] p-6 text-[#F8F6F2] md:p-7">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D]">
                  Private Atelier Appointment
                </p>
                <h3 className="mt-2 font-display text-2xl text-white">
                  Citrine Marbles Showroom — {settings.address || "Udaipur, Rajasthan"}
                </h3>
                <ul className="mt-4 space-y-2.5 text-xs text-white/75">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C8A45D]" />
                    Inspect full-height book-matched Italian &amp; Makrana marble slabs in natural light
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C8A45D]" />
                    Compare Mirror Polish, Honed &amp; Leather surface samples side by side
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C8A45D]" />
                    Direct consultation with our Udaipur stone specialists &amp; logistics team
                  </li>
                </ul>
              </div>
            )}
          </div>
        </ScrollReveal>

        <ScrollReveal direction="right" delayMs={100}>
          <form
            onSubmit={handleSubmit}
            className="border border-[#C8A45D]/30 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="border-b border-[#C8A45D]/20 pb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D]">
                {mode === "estimate" ? "Step 1 · Configure Your Stone Scope" : "Step 1 · Appointment Preferences"}
              </p>
            </div>

            {mode === "estimate" ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="calc-family" className="text-xs uppercase tracking-wider text-[#5E584F]">
                    Stone Category
                  </Label>
                  <select
                    id="calc-family"
                    className="form-control mt-1.5 w-full"
                    value={stoneFamily}
                    onChange={(event) =>
                      setStoneFamily(event.target.value as Exclude<StoneFamily, "All">)
                    }
                  >
                    {(["Italian Marble", "Indian Marble", "Exotic Onyx", "Granite"] as const).map(
                      (family) => (
                        <option key={family} value={family}>
                          {family}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <Label htmlFor="calc-finish" className="text-xs uppercase tracking-wider text-[#5E584F]">
                    Surface Finish
                  </Label>
                  <select
                    id="calc-finish"
                    className="form-control mt-1.5 w-full"
                    value={finish}
                    onChange={(event) => setFinish(event.target.value as StoneFinish)}
                  >
                    {(["Mirror Polish", "Honed", "Brass Inlay", "Leather"] as const).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="calc-app" className="text-xs uppercase tracking-wider text-[#5E584F]">
                    Application
                  </Label>
                  <select
                    id="calc-app"
                    className="form-control mt-1.5 w-full"
                    value={application}
                    onChange={(event) => setApplication(event.target.value as StoneApplication)}
                  >
                    {(["Flooring", "Countertops", "Wall Cladding", "Architectural Décor"] as const).map(
                      (app) => (
                        <option key={app} value={app}>
                          {app}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <Label htmlFor="calc-area" className="text-xs uppercase tracking-wider text-[#5E584F]">
                    Estimated Area (sq. ft.)
                  </Label>
                  <Input
                    id="calc-area"
                    type="number"
                    min={10}
                    max={50000}
                    value={areaSqFt}
                    onChange={(event) => setAreaSqFt(Number(event.target.value) || 10)}
                    className="mt-1.5 rounded-none border-[#DED5C8] bg-[#F8F6F2]"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="visit-date" className="text-xs uppercase tracking-wider text-[#5E584F]">
                    Preferred Date
                  </Label>
                  <Input
                    id="visit-date"
                    type="date"
                    value={visitDate}
                    onChange={(event) => setVisitDate(event.target.value)}
                    className="mt-1.5 rounded-none border-[#DED5C8] bg-[#F8F6F2]"
                  />
                </div>
                <div>
                  <Label htmlFor="visit-slot" className="text-xs uppercase tracking-wider text-[#5E584F]">
                    Preferred Time Slot
                  </Label>
                  <select
                    id="visit-slot"
                    className="form-control mt-1.5 w-full"
                    value={visitSlot}
                    onChange={(event) => setVisitSlot(event.target.value)}
                  >
                    <option value="11:00 AM – 1:00 PM">11:00 AM – 1:00 PM</option>
                    <option value="2:30 PM – 4:30 PM">2:30 PM – 4:30 PM</option>
                    <option value="5:00 PM – 7:00 PM">5:00 PM – 7:00 PM</option>
                  </select>
                </div>
              </div>
            )}

            <div className="mt-6 border-t border-[#C8A45D]/20 pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D]">
                Step 2 · Your Contact Details
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="lead-name">Full Name</Label>
                  <Input
                    id="lead-name"
                    name="name"
                    required
                    placeholder="Architect / Client name"
                    className="mt-1.5 rounded-none border-[#DED5C8] bg-[#F8F6F2]"
                  />
                </div>
                <div>
                  <Label htmlFor="lead-phone">Phone / WhatsApp</Label>
                  <Input
                    id="lead-phone"
                    name="phone"
                    placeholder="+91 ..."
                    className="mt-1.5 rounded-none border-[#DED5C8] bg-[#F8F6F2]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="lead-email">Email Address</Label>
                  <Input
                    id="lead-email"
                    name="email"
                    type="email"
                    required
                    placeholder="you@studio.com"
                    className="mt-1.5 rounded-none border-[#DED5C8] bg-[#F8F6F2]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="lead-notes">Project Notes (optional)</Label>
                  <Textarea
                    id="lead-notes"
                    name="notes"
                    rows={3}
                    placeholder="Share room dimensions, preferred slab vein style, or target delivery city..."
                    className="mt-1.5 rounded-none border-[#DED5C8] bg-[#F8F6F2]"
                  />
                </div>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="mt-6 w-full rounded-none border border-[#C8A45D] bg-[#121212] py-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#C8A45D] transition-colors hover:bg-[#C8A45D] hover:text-[#121212]"
            >
              {submitting
                ? "Submitting to Studio…"
                : mode === "estimate"
                  ? "Request Formal Slab Quote"
                  : "Confirm Showroom Visit Request"}
            </Button>
          </form>
        </ScrollReveal>
      </div>
    </section>
  );
}

export function FloatingWhatsAppButton() {
  const { settings } = useCurrency();
  const [open, setOpen] = useState(false);

  const whatsappHref = buildWhatsAppHref(
    settings,
    "Hello Citrine Marbles, I would like assistance with marble slabs / bespoke stone pieces."
  );

  if (whatsappHref) {
    return (
      <a
        href={whatsappHref}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with Citrine Marbles on WhatsApp"
        className="floating-whatsapp-btn floating-whatsapp-pulse group"
      >
        <MessageCircle className="h-5 w-5 text-[#121212]" />
        <span className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-[#121212] sm:inline">
          WhatsApp Concierge
        </span>
      </a>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-72 border border-[#C8A45D]/45 bg-[#121212] p-5 text-[#F8F6F2] shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D]">
                Citrine Concierge
              </p>
              <p className="mt-1 font-display text-xl text-white">Stone &amp; Quote Desk</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close concierge menu"
              className="text-white/60 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-xs leading-5 text-white/70">
            Connect directly with our Udaipur marble studio for slab pricing, custom carving, or a private showroom tour.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-between border border-[#C8A45D] bg-[#C8A45D] px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#121212]"
            >
              <span>Send Quick Inquiry</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href="/#lead-capture"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-between border border-white/20 px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white hover:border-[#C8A45D]"
            >
              <span>Estimate Requirement</span>
              <Compass className="h-3.5 w-3.5 text-[#C8A45D]" />
            </a>
            {settings.contact_email && (
              <a
                href={`mailto:${settings.contact_email}`}
                className="inline-flex items-center gap-2 pt-1 text-[11px] text-white/70 hover:text-[#C8A45D]"
              >
                <Layers className="h-3.5 w-3.5 text-[#C8A45D]" />
                {settings.contact_email}
              </a>
            )}
            <span className="inline-flex items-center gap-2 text-[11px] text-white/55">
              <MapPin className="h-3.5 w-3.5 text-[#C8A45D]" />
              {settings.address || "Udaipur, Rajasthan"}
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Open Citrine Marbles quick concierge"
        className="floating-whatsapp-btn floating-whatsapp-pulse"
      >
        <MessageCircle className="h-5 w-5 text-[#121212]" />
        <span className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-[#121212] sm:inline">
          WhatsApp / Inquiry
        </span>
      </button>
    </div>
  );
}
