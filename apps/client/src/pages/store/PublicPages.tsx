import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, Gem, Gift, Hand, PackageCheck, Search, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { buildShippingEstimate, getShippingConfig } from "@repo/shared/shipping";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ProductCard } from "@/components/store/ProductCard";
import { NewsletterForm } from "@/components/store/NewsletterForm";
import { StoneSpecModal } from "@/components/store/StoneSpecModal";
import { ContactConciergeView } from "@/components/store/ContactConciergeView";
import {
  HeritageCraftsmanshipSection,
  ProductsAtelierSection,
  RoyalGiftingSection
} from "@/components/store/AtelierSections";
import {
  BeforeAfterShowcase,
  BookmatchUnfoldSection,
  InfiniteStoneMarquee
} from "@/components/store/CinematicMotion";
import {
  ArchitecturalProjectsSection,
  LeadCaptureSection,
  MetricsCounterStrip,
  ScrollReveal
} from "@/components/store/ShowroomSections";
import { useCurrency } from "@/components/store/CurrencyProvider";
import { inferStoneMeta, type StoneShowcaseItem } from "@/lib/stone-catalog";
import { addToCart, getCatalog, getProduct, type ProductSummary } from "@/lib/storefront";
import { usePageMeta } from "@/lib/page-meta";
import { useAnalytics } from "@/components/store/AnalyticsProvider";

function safeAsset(value: string | undefined, fallback: string) {
  return value && (value.startsWith("/") || value.startsWith("https://")) ? value : fallback;
}

function safeHref(value: string | undefined, fallback: string) {
  return value && (value.startsWith("/") || value.startsWith("#") || value.startsWith("https://")) ? value : fallback;
}

type SectionHeight = "fit" | "balanced" | "full";
type SectionSpacing = "tight" | "balanced" | "generous";

function managedSection(
  settings: Record<string, string>,
  page: string,
  section: string,
  baseClass: string,
  defaults: { height?: SectionHeight; spacing?: SectionSpacing; fullBleed?: boolean } = {}
) {
  const configuredHeight = settings[`layout_${page}_${section}_height`];
  const configuredSpacing = settings[`layout_${page}_${section}_spacing`];
  const height: SectionHeight = configuredHeight === "balanced" || configuredHeight === "full" || configuredHeight === "fit"
    ? configuredHeight
    : defaults.height || "fit";
  const spacing: SectionSpacing = configuredSpacing === "tight" || configuredSpacing === "generous" || configuredSpacing === "balanced"
    ? configuredSpacing
    : defaults.spacing || "balanced";
  return {
    className: `${baseClass} managed-section section-height-${height} section-space-${spacing}${defaults.fullBleed ? " managed-full-bleed" : ""}`,
    "data-section-control": `${page}.${section}`
  };
}

type GallerySlide = {
  id: string;
  src: string;
  alt: string;
  href?: string;
  focalX?: number;
  focalY?: number;
};

function parseImageList(value: string | undefined) {
  return (value || "")
    .split("\n")
    .map((line, index) => {
      const [src, alt] = line.split("|").map((part) => part.trim());
      if (!src || (!src.startsWith("/") && !src.startsWith("https://"))) return null;
      return { id: `managed-${index}-${src}`, src, alt: alt || "Citrinemarbles marble craftsmanship" };
    })
    .filter((slide): slide is GallerySlide => Boolean(slide));
}

function uniqueSlides(slides: GallerySlide[]) {
  const seen = new Set<string>();
  return slides.filter((slide) => {
    if (!slide.src || seen.has(slide.src)) return false;
    seen.add(slide.src);
    return true;
  });
}

function MediaSlider({
  slides,
  className,
  intervalSeconds = 0,
  showThumbnails = false,
  label
}: {
  slides: GallerySlide[];
  className: string;
  intervalSeconds?: number;
  showThumbnails?: boolean;
  label: string;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const safeSlides = slides.length ? slides : [{ id: "fallback", src: "/assets/slots/home.hero.jpg", alt: "Citrinemarbles marble décor" }];
  useEffect(() => {
    if (active < safeSlides.length) return;
    setActive(0);
  }, [active, safeSlides.length]);
  useEffect(() => {
    if (intervalSeconds <= 0 || safeSlides.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % safeSlides.length), intervalSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [intervalSeconds, paused, safeSlides.length]);
  const move = (direction: -1 | 1) => setActive((current) => (current + direction + safeSlides.length) % safeSlides.length);
  return (
    <div
      className={className}
      aria-label={label}
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="media-slider-stage">
        {safeSlides.map((slide, index) => (
          slide.href ? (
            <Link key={slide.id} className={`media-slider-link ${index === active ? "is-active" : ""}`} to={slide.href} aria-label={`Open ${slide.alt}`} tabIndex={index === active ? 0 : -1}>
              <img
                src={slide.src}
                alt={index === active ? slide.alt : ""}
                aria-hidden={index !== active}
                className={`media-slider-image ${index === active ? "is-active" : ""}`}
                style={{ objectPosition: `${slide.focalX ?? 50}% ${slide.focalY ?? 50}%` }}
                loading={index === 0 ? "eager" : "lazy"}
              />
            </Link>
          ) : (
            <img
              key={slide.id}
              src={slide.src}
              alt={index === active ? slide.alt : ""}
              aria-hidden={index !== active}
              className={`media-slider-image ${index === active ? "is-active" : ""}`}
              style={{ objectPosition: `${slide.focalX ?? 50}% ${slide.focalY ?? 50}%` }}
              loading={index === 0 ? "eager" : "lazy"}
            />
          )
        ))}
        {safeSlides.length > 1 && (
          <div className="media-slider-controls">
            <button type="button" aria-label={`Show previous ${label} image`} onClick={() => move(-1)}><ChevronLeft className="h-5 w-5" /></button>
            <span>{String(active + 1).padStart(2, "0")} / {String(safeSlides.length).padStart(2, "0")}</span>
            <button type="button" aria-label={`Show next ${label} image`} onClick={() => move(1)}><ChevronRight className="h-5 w-5" /></button>
          </div>
        )}
      </div>
      {showThumbnails && safeSlides.length > 1 && (
        <div className="media-slider-thumbnails" aria-label={`${label} thumbnails`}>
          {safeSlides.map((slide, index) => (
            <button type="button" key={slide.id} aria-label={`Show ${slide.alt}`} aria-current={active === index ? "true" : undefined} onClick={() => setActive(index)}>
              <img src={slide.src} alt="" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function shippingDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

function PageIntro({ eyebrow, title, copy, page = "information" }: { eyebrow: string; title: string; copy: string; page?: string }) {
  const { settings } = useCurrency();
  return (
    <section {...managedSection(settings, page, "intro", "page-intro viewport-section", { height: "fit", spacing: "tight" })}>
      <div className="site-container max-w-4xl text-center">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display-title mt-3">{title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">{copy}</p>
      </div>
    </section>
  );
}

function CatalogLoading() {
  return (
    <div className="product-grid">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="animate-pulse">
          <div className="aspect-[4/5] bg-stone" />
          <div className="mt-4 h-5 w-2/3 bg-stone" />
          <div className="mt-3 h-4 w-full bg-stone" />
        </div>
      ))}
    </div>
  );
}

function BestSellerCarousel({
  products,
  onInspect
}: {
  products: ProductSummary[];
  onInspect?: (product: ProductSummary) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const move = (direction: -1 | 1) => {
    track.current?.scrollBy({ left: direction * track.current.clientWidth * .82, behavior: "smooth" });
  };
  return (
    <div className="product-carousel-shell">
      <div ref={track} className="product-carousel">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} onInspect={onInspect} />
        ))}
      </div>
      {products.length > 1 && (
        <div className="product-carousel-controls" aria-label="Best seller carousel controls">
          <button type="button" onClick={() => move(-1)} aria-label="Show previous best sellers"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" onClick={() => move(1)} aria-label="Show next best sellers"><ChevronRight className="h-5 w-5" /></button>
        </div>
      )}
    </div>
  );
}

const collectionDescriptions: Record<string, string> = {
  bowls: "Handcrafted marble bowls designed for serving, décor styling, and everyday elegance.",
  "candle-holders": "Premium marble candle holders that bring warmth, luxury, and sophistication to any space.",
  serveware: "Marble platters, trays, and serving pieces crafted for modern dining and entertaining.",
  "marble-vessels": "Timeless vessels for flowers, décor accents, and refined interior styling.",
  "decorative-trays": "Elegant marble trays that blend practical use with artistic craftsmanship.",
  "plates-catchalls": "Minimal marble plates and catchalls for keys, jewellery, and tabletop décor.",
  "bath-accessories": "Premium marble bathroom essentials designed to create a calm, spa-like setting.",
  "marble-home-decor": "Artistic marble vases and sculptures for elegant living spaces.",
  "marble-kitchen-dining": "Functional marble essentials for cooking, serving, and hosting.",
  "marble-pooja-essentials": "Sacred marble idols, diyas, and pooja pieces crafted with devotion.",
  "marble-gifts-corporate": "Premium marble gifts for celebrations, business occasions, and lasting impressions.",
  "wedding-event-gifts": "Handcrafted marble giveaways for weddings, celebrations, and events."
};

const categoryEditorial: Record<string, {
  name: string;
  heading: string;
  text: string;
  perfectFor: string;
  whyChoose: string;
}> = {
  bowls: {
    name: "Bowls",
    heading: "Marble Bowls for Décor, Dining & Everyday Elegance",
    text: "Handcrafted marble bowls that combine timeless beauty and everyday functionality. Each piece is carved from premium Makrana and Aravali marble, shaped with precision, and polished to perfection.",
    perfectFor: "Serving snacks, dry fruits, potpourri, or as décor accents.",
    whyChoose: "Authentic marble, smooth finish, durable craftsmanship, handmade in Udaipur."
  },
  "candle-holders": {
    name: "Candle Holders",
    heading: "Handcrafted Marble Candle Holders for Warm, Luxurious Ambience",
    text: "Create a serene atmosphere with marble candle holders designed to complement modern and traditional interiors. Each piece is carved with precision and finished with a soft natural sheen.",
    perfectFor: "Living rooms, bedrooms, festive décor, and gifting.",
    whyChoose: "Premium marble, heat-resistant, hand-polished, elegant design."
  },
  serveware: {
    name: "Serveware",
    heading: "Premium Marble Serveware for Modern Dining",
    text: "Serve in style with elegant marble platters and boards crafted to elevate your dining experience.",
    perfectFor: "Cheese boards, appetizers, festive dining, and hosting.",
    whyChoose: "Food-safe marble, durable, handcrafted, naturally cool surface."
  },
  "marble-vessels": {
    name: "Marble Vessels",
    heading: "Timeless Marble Vessels for Luxury Interior Styling",
    text: "Statement pieces perfect for flowers, décor accents, or standalone styling. Each vessel showcases natural marble beauty with refined craftsmanship.",
    perfectFor: "Entryways, living rooms, hotels, and gifting.",
    whyChoose: "Premium marble, elegant shapes, hand-carved, versatile décor."
  },
  "decorative-trays": {
    name: "Decorative Trays",
    heading: "Elegant Marble Trays for Décor, Serving & Styling",
    text: "Functional and artistic trays that elevate any space. Use them for serving, organizing, or styling.",
    perfectFor: "Coffee tables, vanities, candle setups, and wedding gifts.",
    whyChoose: "Durable marble, smooth edges, multi-purpose use, handcrafted precision."
  },
  "plates-catchalls": {
    name: "Plates & Catchalls",
    heading: "Minimalist Marble Plates & Catchalls for Everyday Luxury",
    text: "Designed for modern homes that appreciate simplicity and elegance. Perfect for organizing small essentials or adding a stylish touch to décor.",
    perfectFor: "Keys, jewelry, bedside tables, and gifting.",
    whyChoose: "Refined finish, compact design, durable marble, artisan-made."
  },
  "bath-accessories": {
    name: "Bath Accessories",
    heading: "Luxury Marble Bath Accessories for a Spa-Like Experience",
    text: "Transform your bathroom with handcrafted marble dispensers, trays, and accessories that bring elegance and functionality.",
    perfectFor: "Home bathrooms, spas, hotels, and gifting.",
    whyChoose: "Water-resistant marble, smooth finish, durable, handcrafted in Udaipur."
  },
  "marble-home-decor": {
    name: "Marble Home Décor",
    heading: "Handcrafted Marble Décor for Elegant Living Spaces",
    text: "Artistic marble vases, sculptures, and décor accents that reflect Rajasthan’s heritage and modern design.",
    perfectFor: "Living rooms, offices, and gifting.",
    whyChoose: "Authentic marble, timeless design, artisan craftsmanship."
  },
  "marble-kitchen-dining": {
    name: "Marble Kitchen & Dining",
    heading: "Functional Marble Essentials for Modern Kitchens",
    text: "Premium marble kitchenware that blends style and practicality — from coasters to serving platters.",
    perfectFor: "Cooking, serving, and hosting.",
    whyChoose: "Food-safe marble, durable, handcrafted, elegant finish."
  },
  "marble-pooja-essentials": {
    name: "Marble Pooja Essentials",
    heading: "Sacred Marble Pooja Items Crafted with Devotion",
    text: "Marble idols, diyas, and pooja thalis designed to bring purity and grace to your rituals.",
    perfectFor: "Daily worship, gifting, and festive occasions.",
    whyChoose: "Authentic marble, handcrafted detail, spiritual elegance."
  },
  "marble-gifts-corporate": {
    name: "Marble Gifts & Corporate",
    heading: "Premium Marble Gifts for Every Occasion",
    text: "Elegant handcrafted marble pieces ideal for corporate gifting, anniversaries, and celebrations.",
    perfectFor: "Business gifts, festive giveaways, and décor gifting.",
    whyChoose: "Premium finish, customizable options, artisan-made."
  },
  "wedding-event-gifts": {
    name: "Wedding & Event Gifts",
    heading: "Handcrafted Marble Giveaways for Weddings & Celebrations",
    text: "Elegant marble gifts perfect for weddings, engagements, poojas, anniversaries, and corporate events. Each piece is handmade in Udaipur, blending tradition and luxury.",
    perfectFor: "Wedding planners, event hosts, and bulk gifting.",
    whyChoose: "Customizable designs, premium marble, durable keepsakes, bulk order support."
  }
};

const DEFAULT_ARCHITECTURAL_TESTIMONIALS: Array<[string, string]> = [
  [
    "Ar. Raghavendra Singhania · Principal Architect, Jaipur",
    "The Makrana Albeta and carved marble accents from Citrine Marbles elevated our villa courtyard with museum-grade veining and crisp hand-finished edges."
  ],
  [
    "Meera & Kabir Kapoor · Private Residence, South Delhi",
    "From personal stone block video selection in Udaipur to crate-packed delivery, every piece arrived flawless and deeply refined."
  ],
  [
    "Atelier Vana Hospitality · Boutique Resort, Udaipur",
    "Their custom marble vessels, candle pillars, and fluted platters anchor our dining suites with quiet, timeless architectural luxury."
  ]
];

export function HomePage() {
  const featured = useQuery({ queryKey: ["catalog", "featured"], queryFn: () => getCatalog({ featured: true }) });
  const categories = featured.data?.categories ?? [];
  const products = useMemo(() => featured.data?.products ?? [], [featured.data?.products]);
  const { settings } = useCurrency();
  const [inspectedProduct, setInspectedProduct] = useState<StoneShowcaseItem | null>(null);
  usePageMeta({
    title: settings.home_seo_title || "Premium Handcrafted Marble & Architectural Stone from Udaipur | Citrinemarbles",
    description: settings.home_seo_description || "Discover timeless marble creations and architectural stone handcrafted in Udaipur. Shop bowls, trays, serveware and bespoke slabs at Citrinemarbles.",
    image: safeAsset(settings.home_hero_image, "/assets/slots/home.hero.jpg")
  });
  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const heroSlides = useMemo(() => {
    const productSlides = products
      .filter((product) => Boolean(product.coverImage))
      .slice(0, 5)
      .map((product) => ({
        id: product.id,
        src: product.coverImage,
        alt: product.coverAlt || `${product.name} marble home décor`,
        label: product.categoryName || "Featured object",
        name: product.name,
        focalX: product.focalX,
        focalY: product.focalY,
        staticSlot: false
      }));
    return [
      {
        id: "citrinemarbles-studio",
        src: safeAsset(settings.home_hero_image, "/assets/slots/home.hero.jpg"),
        alt: "Premium handcrafted marble décor from Udaipur arranged in a warm interior",
        label: "The Citrinemarbles Atelier",
        name: "Architectural stone & marble for considered spaces",
        focalX: 50,
        focalY: 50,
        staticSlot: true
      },
      ...productSlides
    ];
  }, [products, settings.home_hero_image]);
  const configuredInterval = Number(settings.hero_slider_interval_seconds || "5");
  const intervalSeconds = [5, 10, 15, 30].includes(configuredInterval) ? configuredInterval : 5;
  const collectionOrder = [
    "bowls", "candle-holders", "serveware", "marble-vessels", "decorative-trays", "plates-catchalls",
    "bath-accessories", "marble-home-decor", "marble-kitchen-dining", "marble-pooja-essentials",
    "marble-gifts-corporate"
  ];
  const homeCategories = categories
    .filter((category) => category.slug !== "wedding-event-gifts")
    .sort((a, b) => {
      const aIndex = collectionOrder.indexOf(a.slug);
      const bIndex = collectionOrder.indexOf(b.slug);
      return (aIndex < 0 ? Number.MAX_SAFE_INTEGER : aIndex) - (bIndex < 0 ? Number.MAX_SAFE_INTEGER : bIndex);
    });
  const configuredTestimonials = (settings.testimonials_content || "")
    .split("\n")
    .map((line) => line.split("|").map((part) => part.trim()))
    .filter((entry): entry is [string, string] => entry.length >= 2 && Boolean(entry[0]) && Boolean(entry[1]));
  const testimonials = configuredTestimonials.length ? configuredTestimonials : DEFAULT_ARCHITECTURAL_TESTIMONIALS;

  useEffect(() => {
    if (activeSlide < heroSlides.length) return;
    setActiveSlide(0);
  }, [activeSlide, heroSlides.length]);

  useEffect(() => {
    if (heroSlides.length < 2 || sliderPaused) return;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % heroSlides.length);
    }, intervalSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length, intervalSeconds, sliderPaused]);

  const showPrevious = () => setActiveSlide((current) => (current - 1 + heroSlides.length) % heroSlides.length);
  const showNext = () => setActiveSlide((current) => (current + 1) % heroSlides.length);
  const currentSlide = heroSlides[activeSlide] ?? heroSlides[0];
  const heroTitleText = settings.home_hero_heading || "Sculpted Stone & Marble for Considered Architecture";
  const heroWords = heroTitleText.split(/\s+/).filter(Boolean);
  const splitIdx = Math.ceil(heroWords.length / 2);
  const heroLineOne = heroWords.slice(0, splitIdx).join(" ");
  const heroLineTwo = heroWords.slice(splitIdx).join(" ");

  return (
    <>
      <section
        {...managedSection(settings, "home", "hero", "luxury-hero viewport-section", { height: "full", spacing: "tight", fullBleed: true })}
        aria-roledescription="carousel"
        aria-label="Citrinemarbles architectural stone showcase"
        onMouseEnter={() => setSliderPaused(true)}
        onMouseLeave={() => setSliderPaused(false)}
        onFocusCapture={() => setSliderPaused(true)}
        onBlurCapture={() => setSliderPaused(false)}
      >
        <div className="luxury-hero-backdrop" aria-live="off">
          {heroSlides.map((slide, index) => (
            <img
              key={slide.id}
              {...(slide.staticSlot ? { "data-image-slot": "home.hero" } : {})}
              src={slide.src}
              alt={index === activeSlide ? slide.alt : ""}
              aria-hidden={index !== activeSlide}
              className={`luxury-hero-slide ${index === activeSlide ? "is-active" : ""}`}
              style={{ objectPosition: `${slide.focalX}% ${slide.focalY}%` }}
              width={1600}
              height={1000}
              loading={index === 0 ? "eager" : "lazy"}
            />
          ))}
        </div>
        <div className="luxury-hero-scrim" />

        <div className="site-container relative z-[2] flex min-h-[100svh] flex-col justify-between pb-10 pt-28 md:pb-12 md:pt-36">
          <div className="my-auto max-w-4xl">
            <p className="hero-stagger-1 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C8A45D]">
              <span className="inline-block h-px w-8 bg-[#C8A45D]" />
              Udaipur Architectural Stone &amp; Marble Showroom
            </p>
            <h1 className="mt-5 font-display text-5xl font-normal leading-[0.98] tracking-[-0.02em] text-[#F8F6F2] sm:text-6xl lg:text-[5.25rem]">
              <span className="hero-line-mask">
                <span className="hero-line-reveal-1 block">{heroLineOne}</span>
              </span>
              {heroLineTwo && (
                <span className="hero-line-mask">
                  <span className="hero-line-reveal-2 block">{heroLineTwo}</span>
                </span>
              )}
            </h1>
            <p className="hero-stagger-3 mt-6 max-w-xl text-base leading-8 text-white/80 md:text-lg">
              {settings.home_hero_subheading || "Timeless Italian & Makrana marble slabs, bespoke architectural surfaces, and handcrafted marble objects shaped by Udaipur master artisans with over 15 years of heritage."}
            </p>
            <div className="hero-stagger-4 mt-9 flex flex-wrap items-center gap-3.5">
              <a
                href={safeHref(settings.home_hero_primary_link, "#stone-gallery")}
                className="inline-flex min-h-[3.1rem] items-center justify-center gap-2 border border-[#C8A45D] bg-[#C8A45D] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#121212] transition-all duration-300 hover:bg-[#d5b26c]"
              >
                {settings.home_hero_primary_label || "Explore Stone Gallery"}
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={safeHref(settings.home_hero_secondary_link, "#lead-capture")}
                className="inline-flex min-h-[3.1rem] items-center justify-center border border-white/40 bg-white/10 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F2] backdrop-blur-md transition-all duration-300 hover:border-[#C8A45D] hover:text-[#C8A45D]"
              >
                {settings.home_hero_secondary_label || "Estimate Requirement / Visit"}
              </a>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-white/15 pt-5">
            <div className="border-l border-[#C8A45D] pl-4">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A45D]">
                {currentSlide.label}
              </span>
              <strong className="mt-1 block font-display text-xl font-normal text-[#F8F6F2]">
                {currentSlide.name}
              </strong>
            </div>

            <a
              href="#stone-gallery"
              className="hero-scroll-cue hidden flex-col items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C8A45D] md:inline-flex"
              aria-label="Scroll down to stone gallery"
            >
              <span>Scroll</span>
              <span className="hero-scroll-line" />
            </a>

            {heroSlides.length > 1 && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={showPrevious}
                  aria-label="Show previous image"
                  className="grid h-10 w-10 place-items-center border border-white/25 bg-[#121212]/60 text-white backdrop-blur-md transition-colors hover:border-[#C8A45D] hover:text-[#C8A45D]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="hidden items-center gap-1.5 sm:flex" aria-label="Choose featured image">
                  {heroSlides.map((slide, index) => (
                    <button
                      type="button"
                      key={slide.id}
                      className={`h-1 rounded-full transition-all duration-300 ${
                        index === activeSlide ? "w-8 bg-[#C8A45D]" : "w-3.5 bg-white/30 hover:bg-white/60"
                      }`}
                      onClick={() => setActiveSlide(index)}
                      aria-label={`Show image ${index + 1}: ${slide.name}`}
                      aria-current={index === activeSlide ? "true" : undefined}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Show next image"
                  className="grid h-10 w-10 place-items-center border border-white/25 bg-[#121212]/60 text-white backdrop-blur-md transition-colors hover:border-[#C8A45D] hover:text-[#C8A45D]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <InfiniteStoneMarquee />

      <MetricsCounterStrip />

      <ProductsAtelierSection products={products} />

      <BookmatchUnfoldSection />

      <BeforeAfterShowcase />

      <RoyalGiftingSection />

      <section id="collections" {...managedSection(settings, "home", "collections", "site-container viewport-section viewport-section-inner scroll-mt-28", { height: "fit", spacing: "balanced" })}>
        <ScrollReveal>
          <div className="max-w-3xl">
            <p className="eyebrow">Featured collections</p>
            <h2 className="section-title mt-3 text-[#1A1A1A]">{settings.home_collections_heading || "Shop our marble collections"}</h2>
            <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
              {settings.home_collections_body || "Explore handcrafted forms for serving, styling, gifting, and everyday rituals throughout the home."}
            </p>
          </div>
        </ScrollReveal>
        <ScrollReveal delayMs={80}>
          <div className="collection-grid mt-8">
            {homeCategories.map((category, index) => (
              <Link className="collection-card" to={`/category/${category.slug}`} key={category.id}>
                <span className="collection-number">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{category.name}</h3>
                  <p>{collectionDescriptions[category.slug] || category.description}</p>
                </div>
                <ArrowRight className="collection-arrow h-5 w-5 text-[#C5A059]" />
              </Link>
            ))}
            <Link className="collection-card" to="/category/wedding-event-gifts" key="wedding-event-gifts">
              <span className="collection-number">{String(homeCategories.length + 1).padStart(2, "0")}</span>
              <div>
                <h3>Wedding &amp; Event Gifts</h3>
                <p>Elegant handcrafted marble giveaways perfect for weddings, engagements, poojas, anniversaries, and corporate events.</p>
              </div>
              <ArrowRight className="collection-arrow h-5 w-5 text-[#C5A059]" />
            </Link>
          </div>
        </ScrollReveal>
        <ScrollReveal delayMs={120}>
          <aside className="event-gifts-banner bg-[#1A1A1A] border border-[#C5A059]/30" aria-label="Wedding and event gifting">
            <p className="text-[#F9F8F6]">Planning a wedding or event? Explore our handcrafted marble return gifts.</p>
            <Link className="event-gifts-link text-[#C5A059] border-[#C5A059]" to="/category/wedding-event-gifts">
              View Gifts <ArrowRight className="h-4 w-4" />
            </Link>
          </aside>
        </ScrollReveal>
      </section>

      <section {...managedSection(settings, "home", "why", "viewport-section bg-[#F2EFE9]", { height: "fit", spacing: "balanced" })}>
        <div className="site-container">
          <ScrollReveal>
            <div>
              <p className="eyebrow">Why Citrinemarbles</p>
              <h2 className="section-title mt-3 text-[#1A1A1A]">{settings.home_why_heading || "Why choose Citrinemarbles"}</h2>
            </div>
          </ScrollReveal>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [ShieldCheck, "Authentic marble only", "Premium Makrana, Aravali & Italian marble — no composites and no shortcuts."],
              [Hand, "Skilled Udaipur artisans", "Each piece is shaped, carved, and polished by experienced hands."],
              [Gem, "Premium quality & finish", "Strict quality checks support durability, smooth finishing, and refined detail."],
              [PackageCheck, "Secure worldwide shipping", "Protective packaging and reliable delivery help every piece travel safely."]
            ].map(([Icon, title, copy], index) => (
              <ScrollReveal key={String(title)} delayMs={index * 70}>
                <article className="h-full border border-[#C5A059]/25 bg-white p-6 transition-all duration-300 hover:border-[#C5A059]/70">
                  <Icon className="h-7 w-7 text-[#C5A059]" />
                  <h3 className="mt-5 font-display text-2xl text-[#1A1A1A]">{String(title)}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{String(copy)}</p>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section {...managedSection(settings, "home", "best", "site-container viewport-section viewport-section-inner", { height: "fit", spacing: "balanced" })}>
        <ScrollReveal>
          <div className="section-heading">
            <div>
              <p className="eyebrow">Most loved</p>
              <h2 className="section-title mt-3 text-[#1A1A1A]">{settings.home_best_heading || "Best sellers"}</h2>
              <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
                {settings.home_best_body || "Discover our most-loved handcrafted marble pieces, curated for style, utility, and timeless appeal."}
              </p>
            </div>
            <Link className="text-link border-[#C5A059] text-[#1A1A1A]" to="/shop">View all products <ArrowRight className="h-4 w-4 text-[#C5A059]" /></Link>
          </div>
        </ScrollReveal>
        <div className="mt-8">
          {featured.isPending ? <CatalogLoading /> : products.length ? (
            <BestSellerCarousel
              products={products}
              onInspect={(product) => setInspectedProduct(inferStoneMeta(product))}
            />
          ) : (
            <div className="empty-state">Featured products will appear here when they are selected in admin.</div>
          )}
        </div>
      </section>

      <HeritageCraftsmanshipSection
        heading={settings.home_story_heading}
        body={settings.home_story_body}
        storyImage={safeAsset(settings.home_story_image, "/assets/slots/about.craftsmanship.jpg")}
      />

      <ArchitecturalProjectsSection />

      <section {...managedSection(settings, "home", "craft-preview", "craftsmanship-callout viewport-section craft-preview border-t border-[#C5A059]/20", { height: "balanced", spacing: "balanced", fullBleed: true })}>
        <div className="site-container grid gap-8 py-14 md:grid-cols-[1fr_.8fr] md:items-end md:py-16">
          <ScrollReveal direction="left">
            <div>
              <p className="eyebrow text-[#C5A059]">Craftsmanship</p>
              <h2 className="mt-3 max-w-4xl font-display text-4xl leading-[.98] text-white md:text-6xl">
                {settings.craftsmanship_preview_heading || "Crafted with tradition. Designed for today."}
              </h2>
            </div>
          </ScrollReveal>
          <ScrollReveal direction="right" delayMs={80}>
            <div>
              <p className="leading-7 text-white/70">
                {settings.craftsmanship_preview_body || "Our artisans transform raw marble into elegant décor using techniques passed down through generations. From carving to polishing, every step reflects skill, patience, and dedication."}
              </p>
              <Link className="mt-6 inline-flex items-center gap-2 border-b border-[#C5A059] pb-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#C5A059] transition-colors hover:text-white" to="/craftsmanship">
                Explore our craftsmanship <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section {...managedSection(settings, "home", "testimonials", "testimonials-section viewport-section bg-[#F9F8F6]", { height: "fit", spacing: "balanced" })}>
        <div className="site-container">
          <ScrollReveal>
            <p className="eyebrow">Testimonials</p>
            <div className="section-heading mt-3">
              <h2 className="section-title text-[#1A1A1A]">{settings.home_testimonials_heading || "What our architects & collectors say"}</h2>
              <p className="max-w-md text-sm leading-7 text-muted-foreground">{settings.home_testimonials_body || "Voices from residences, design studios, and bespoke commissions crafted in Udaipur."}</p>
            </div>
          </ScrollReveal>
          <ScrollReveal delayMs={90}>
            <div className="testimonial-track">
              {testimonials.map(([name, quote], index) => (
                <figure key={`${name}-${index}`} className="border-[#C5A059]/30 bg-white">
                  <blockquote>“{quote}”</blockquote>
                  <figcaption className="text-[#C5A059]">{name}</figcaption>
                </figure>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      <LeadCaptureSection />

      <section {...managedSection(settings, "home", "newsletter", "newsletter-section viewport-section border-t border-[#C5A059]/20", { height: "fit", spacing: "balanced", fullBleed: true })}>
        <div className="site-container grid gap-8 py-12 md:grid-cols-[1fr_1fr] md:items-end md:py-14">
          <div>
            <p className="eyebrow text-[#C5A059]">Stay updated</p>
            <h2 className="mt-3 max-w-xl font-display text-4xl leading-tight text-white md:text-5xl">
              {settings.home_newsletter_heading || "New arrivals, curated stone lots, and décor inspiration."}
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/65">{settings.home_newsletter_body || "Delivered thoughtfully to your inbox."}</p>
          </div>
          <NewsletterForm />
        </div>
      </section>

      <StoneSpecModal
        item={inspectedProduct}
        open={Boolean(inspectedProduct)}
        onOpenChange={(open) => {
          if (!open) setInspectedProduct(null);
        }}
      />
    </>
  );
}

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [draftSearch, setDraftSearch] = useState(params.get("q") ?? "");
  const [inspectedProduct, setInspectedProduct] = useState<StoneShowcaseItem | null>(null);
  const category = params.get("category") ?? "";
  const search = params.get("q") ?? "";
  const { settings } = useCurrency();
  const catalog = useQuery({
    queryKey: ["catalog", category, search],
    queryFn: () => getCatalog({ category: category || undefined, search: search || undefined })
  });
  usePageMeta({
    title: settings.shop_seo_title || "Marble Home Décor Collection | Citrinemarbles",
    description: settings.shop_seo_description || "Browse Citrinemarbles marble bowls, serveware, vessels, trays, candle holders and bath accessories.",
    image: safeAsset(settings.shop_hero_image, catalog.data?.products.find((product) => product.coverImage)?.coverImage || "/assets/slots/home.hero.jpg")
  });
  const imageProducts = (catalog.data?.products ?? []).filter((product) => Boolean(product.coverImage)).slice(0, 3);
  const shopImages = [
    {
      src: safeAsset(settings.shop_hero_image, imageProducts[0]?.coverImage || "/assets/slots/home.hero.jpg"),
      alt: imageProducts[0]?.coverAlt || "Handcrafted marble décor from Citrinemarbles"
    },
    {
      src: imageProducts[1]?.coverImage || "/assets/slots/about.craftsmanship.jpg",
      alt: imageProducts[1]?.coverAlt || "Udaipur marble craftsmanship"
    },
    {
      src: imageProducts[2]?.coverImage || "/assets/slots/home.hero.jpg",
      alt: imageProducts[2]?.coverAlt || "Citrinemarbles marble home décor collection"
    }
  ];

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const next = new URLSearchParams(params);
    if (draftSearch.trim()) {
      next.set("q", draftSearch.trim());
    } else {
      next.delete("q");
    }
    setParams(next);
  };

  return (
    <>
      <section {...managedSection(settings, "shop", "intro", "shop-hero viewport-section", { height: "full", spacing: "tight", fullBleed: true })}>
        <div className="site-container shop-hero-grid">
          <div className="shop-hero-copy">
            <p className="eyebrow">{settings.shop_hero_eyebrow || "The Citrinemarbles collection"}</p>
            <h1 className="display-title mt-3">{settings.shop_hero_heading || "Handcrafted marble, made for beautiful living."}</h1>
            <p>{settings.shop_hero_body || "Explore sculptural bowls, trays, serveware, candle holders and gifting pieces shaped by skilled artisans in Udaipur. Every natural marble object is made to bring lasting beauty and useful elegance into the home."}</p>
            <a className="hero-cta hero-cta-primary" href="#products">{settings.shop_hero_button_label || "Browse all products"}</a>
          </div>
          <div className="shop-hero-gallery" aria-label="A selection of Citrinemarbles marble products">
            {shopImages.map((image, index) => (
              <figure key={`${image.src}-${index}`} className={index === 0 ? "shop-hero-feature" : ""}>
                <img
                  {...(index === 0 ? { "data-image-slot": "shop.hero" } : {})}
                  src={image.src}
                  alt={image.alt}
                  loading={index === 0 ? "eager" : "lazy"}
                />
              </figure>
            ))}
          </div>
        </div>
      </section>
      <section id="products" {...managedSection(settings, "shop", "catalog", "site-container catalog-section viewport-section viewport-section-inner scroll-mt-28", { height: "fit", spacing: "balanced" })}>
        <div className="catalog-toolbar">
          <div className="flex flex-wrap gap-2">
            <button className={`filter-pill ${!category ? "active" : ""}`} onClick={() => {
              const next = new URLSearchParams(params); next.delete("category"); setParams(next);
            }}>All</button>
            {(catalog.data?.categories ?? []).map((item) => (
              <button key={item.id} className={`filter-pill ${category === item.slug ? "active" : ""}`} onClick={() => {
                const next = new URLSearchParams(params); next.set("category", item.slug); setParams(next);
              }}>{item.name}</button>
            ))}
          </div>
          <form onSubmit={submitSearch} className="search-box">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input aria-label="Search products" value={draftSearch} onChange={(event) => setDraftSearch(event.target.value)} placeholder="Search collection" />
          </form>
        </div>
        {catalog.isPending ? <CatalogLoading /> : catalog.data?.products.length ? (
          <div className="product-grid">
            {catalog.data.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onInspect={(selected) => setInspectedProduct(inferStoneMeta(selected))}
              />
            ))}
          </div>
        ) : <div className="empty-state">No products match this view.</div>}
      </section>
      <ProductsAtelierSection
        products={catalog.data?.products ?? []}
        id="atelier-showcase"
        eyebrow="Curated Atelier Tabs"
        title="Architectural Slabs, Onyx & Bespoke Inlay"
        maxAllItems={12}
      />
      <StoneSpecModal
        item={inspectedProduct}
        open={Boolean(inspectedProduct)}
        onOpenChange={(open) => {
          if (!open) setInspectedProduct(null);
        }}
      />
    </>
  );
}

export function CategoryPage() {
  const { slug = "" } = useParams();
  const { settings } = useCurrency();
  const catalog = useQuery({ queryKey: ["catalog", "category", slug], queryFn: () => getCatalog({ category: slug }) });
  const featured = useQuery({
    queryKey: ["catalog", "event-ribbon"],
    queryFn: () => getCatalog({ featured: true }),
    enabled: slug === "wedding-event-gifts"
  });
  const current = catalog.data?.categories.find((item) => item.slug === slug);
  const editorial = categoryEditorial[slug];
  const categoryName = current?.name || editorial?.name || "Collection";
  const managedRibbon = parseImageList(settings.wedding_event_image_bar);
  const eventRibbonSlides = uniqueSlides([
    ...managedRibbon,
    ...(catalog.data?.products ?? []).filter((product) => product.coverImage).map((product) => ({
      id: `category-${product.id}`,
      src: product.coverImage,
      alt: product.coverAlt || `${product.name} handcrafted marble gift`
    })),
    ...(featured.data?.products ?? []).filter((product) => product.coverImage).slice(0, 8).map((product) => ({
      id: `featured-${product.id}`,
      src: product.coverImage,
      alt: product.coverAlt || `${product.name} handcrafted marble gift`
    }))
  ]);
  const eventSliderSlides = uniqueSlides([
    ...(catalog.data?.products ?? []).filter((product) => product.coverImage).map((product) => ({
      id: `event-product-${product.id}`,
      src: product.coverImage,
      alt: product.coverAlt || `${product.name} handcrafted marble gift`,
      href: `/product/${product.slug}`
    })),
    ...(featured.data?.products ?? []).filter((product) => product.coverImage).slice(0, 8).map((product) => ({
      id: `event-featured-${product.id}`,
      src: product.coverImage,
      alt: product.coverAlt || `${product.name} handcrafted marble gift`,
      href: `/product/${product.slug}`
    }))
  ]);
  const configuredEventInterval = Number(settings.wedding_event_slider_interval_seconds || settings.craft_slider_interval_seconds || "8");
  const eventSliderInterval = [5, 8, 10, 15, 30].includes(configuredEventInterval) ? configuredEventInterval : 8;
  usePageMeta({
    title: current?.seoTitle || `${categoryName} | Citrinemarbles – Handcrafted Marble Décor`,
    description: current?.seoDescription || editorial?.text || current?.description || "Explore handcrafted marble décor from Udaipur, made for modern living."
  });
  return (
    <>
      <section {...managedSection(settings, "category", "intro", `category-page-intro viewport-section${slug === "wedding-event-gifts" ? " event-category-intro" : ""}`, { height: "fit", spacing: "tight" })}>
        {slug === "wedding-event-gifts" && eventRibbonSlides.length > 0 && (
          <div className="event-product-ribbon" aria-label="Wedding and event gift inspiration">
            <div className="event-product-ribbon-track">
              {[...eventRibbonSlides, ...eventRibbonSlides].map((slide, index) => (
                <figure key={`${slide.id}-${index}`} aria-hidden={index >= eventRibbonSlides.length}>
                  <img src={slide.src} alt={index < eventRibbonSlides.length ? slide.alt : ""} loading={index < 4 ? "eager" : "lazy"} />
                </figure>
              ))}
            </div>
          </div>
        )}
        <div className="site-container">
          <p className="eyebrow">Citrinemarbles collection</p>
          <h1 className="display-title mt-3">{categoryName}</h1>
          {editorial ? (
          <article className="category-editorial">
            <p className="eyebrow">Made for considered living</p>
            <h2>{editorial.heading}</h2>
            <p className="category-editorial-intro">{editorial.text}</p>
            <div className="category-editorial-details">
              <article>
                <span className="category-detail-icon"><Gift className="h-5 w-5" /></span>
                <div><strong>Perfect for</strong><p>{editorial.perfectFor}</p></div>
              </article>
              <article>
                <span className="category-detail-icon"><BadgeCheck className="h-5 w-5" /></span>
                <div><strong>Why choose Citrinemarbles</strong><p>{editorial.whyChoose}</p></div>
              </article>
            </div>
          </article>
          ) : <p className="category-editorial-intro">{current?.description || "A curated edit of hand-finished marble forms."}</p>}
        </div>
      </section>
      {slug === "wedding-event-gifts" && <RoyalGiftingSection />}
      {slug === "wedding-event-gifts" && eventSliderSlides.length > 0 && (
        <section {...managedSection(settings, "category", "event-featured", "event-gift-slider-section viewport-section", { height: "fit", spacing: "tight" })}>
          <div className="site-container event-gift-slider-grid">
            <div className="event-gift-slider-copy">
              <p className="eyebrow">Gift inspiration</p>
              <h2 className="section-title">Made to be remembered.</h2>
              <p>Explore handcrafted marble pieces selected for return gifts, intimate celebrations, and thoughtful corporate moments.</p>
              <p className="event-gift-slider-note">Select an image to open its product details.</p>
            </div>
            <MediaSlider
              slides={eventSliderSlides}
              className="event-gift-slider-media"
              label="Wedding and event gift products"
              intervalSeconds={eventSliderInterval}
            />
          </div>
        </section>
      )}
      <section {...managedSection(settings, "category", "catalog", "site-container catalog-section viewport-section viewport-section-inner", { height: "fit", spacing: "tight" })}>
        {catalog.isPending ? <CatalogLoading /> : catalog.data?.products.length ? (
          <div className="product-grid">{catalog.data.products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        ) : <div className="empty-state">This collection is being prepared.</div>}
      </section>
    </>
  );
}

export function ProductPage() {
  const { slug = "" } = useParams();
  const query = useQuery({ queryKey: ["product", slug], queryFn: () => getProduct(slug) });
  const product = query.data?.product;
  const [selectedId, setSelectedId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [shippingZoneId, setShippingZoneId] = useState("");
  const selected = product?.variants.find((item) => item.id === selectedId) ?? product?.variants[0];
  const { format, currency, baseCurrency, rateDate, settings } = useCurrency();
  const { track } = useAnalytics();
  const shippingConfig = useMemo(() => getShippingConfig(settings), [settings]);
  const shippingZones = shippingConfig.zones.filter((zone) => zone.active);
  const selectedShippingZone = shippingZones.find((zone) => zone.id === shippingZoneId) ?? shippingZones[0] ?? null;
  const preparationDays = selected?.stockMode === "made_to_order"
    ? selected.leadTimeDays ?? shippingConfig.readyHandlingDays
    : shippingConfig.readyHandlingDays;
  const shippingEstimate = buildShippingEstimate(shippingConfig, selectedShippingZone, preparationDays);
  useEffect(() => {
    if (!product) return;
    track("product_view", {
      productId: product.id,
      variantId: product.variants[0]?.id,
      sku: product.variants[0]?.sku
    });
  }, [product?.id, track]);
  usePageMeta({
    title: product?.seoTitle || `${product?.name || "Product"} | Citrinemarbles – Handcrafted Marble Décor`,
    description: product?.seoDescription || `Shop authentic marble ${product?.categoryName || "home décor"} crafted in Udaipur. Elegant, durable, and timeless.`,
    image: product?.coverImage || undefined
  });

  if (query.isPending) return <section className="site-container py-24"><CatalogLoading /></section>;
  if (!product) return <PageIntro eyebrow="Collection" title="Product not found" copy="This object may have moved or is no longer available." />;
  const gallery = product.images.length ? product.images : [{ id: "placeholder", url: "", altText: product.name, focalX: 50, focalY: 50, sortOrder: 0, isCover: true, mediaAssetId: null }];
  const unavailable = selected && selected.stockMode !== "made_to_order" && selected.availableQuantity <= 0;

  const add = async () => {
    if (!selected || !product) return;
    try {
      await addToCart(selected.id, quantity);
      track("add_to_cart", {
        productId: product.id,
        variantId: selected.id,
        sku: selected.sku
      });
      toast.success("Added to your cart");
    } catch (error) {
      if (error instanceof Error && /unauth|session|sign/i.test(error.message)) {
        toast.error("Please sign in before adding items.");
      } else {
        toast.error(error instanceof Error ? error.message : "Could not add this product");
      }
    }
  };

  const gallerySlides = gallery.map((image) => ({
    id: image.id,
    src: image.url || "/assets/slots/home.hero.jpg",
    alt: image.altText || product.name,
    focalX: image.focalX,
    focalY: image.focalY
  }));
  return (
    <>
      <section {...managedSection(settings, "product", "overview", "site-container product-overview viewport-section viewport-section-inner", { height: "full", spacing: "tight" })}>
        <div className="product-overview-grid">
          <MediaSlider slides={gallerySlides} className="product-gallery product-gallery-slider" label={`${product.name} product gallery`} showThumbnails />
          <div>
            <p className="eyebrow">{product.categoryName}</p>
            <h1 className="mt-3 font-display text-4xl leading-[1.05] md:text-6xl">{product.name}</h1>
            <p className="mt-5 text-base leading-7 text-muted-foreground md:text-lg">{product.summary}</p>
            <div className="mt-6 border-y border-walnut/20 py-4">
              <p className="text-2xl font-semibold">{format(selected?.priceCents ?? product.priceCents)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Shown in {currency}. Base prices are maintained in {baseCurrency}{rateDate ? ` · rate dated ${rateDate}` : ""}.</p>
            </div>
            {product.isSample && <p className="sample-note mt-5">Sample product details — update these in the admin panel before public launch.</p>}
          </div>
        </div>
      </section>

      <section {...managedSection(settings, "product", "details", "product-details-section viewport-section", { height: "fit", spacing: "balanced" })}>
        <div className="site-container product-details-grid">
          <div>
            <p className="eyebrow">Product details</p>
            <h2 className="section-title mt-3">Designed for meaningful everyday use.</h2>
            <p className="mt-5 max-w-2xl leading-7 text-muted-foreground">{product.description}</p>
          </div>
          <div className="product-specifications">
            <div><p className="detail-label">Material</p><p>{product.material}</p></div>
            <div><p className="detail-label">Dimensions</p><p>{product.dimensions}</p></div>
            <div><p className="detail-label">Weight</p><p>{product.weightGrams ? `${(product.weightGrams / 1000).toFixed(2)} kg` : "To be confirmed"}</p></div>
            <div><p className="detail-label">Usage ideas</p><p>Style, serve, organise, or gift according to the form and finish of this piece.</p></div>
          </div>
        </div>
      </section>

      <section {...managedSection(settings, "product", "purchase", "site-container product-purchase viewport-section viewport-section-inner", { height: "fit", spacing: "balanced" })}>
        <div className="product-purchase-panel">
          <div>
            <p className="eyebrow">Bring it home</p>
            <h2 className="section-title mt-3">Select your piece.</h2>
            <p className="mt-4 text-muted-foreground">{format(selected?.priceCents ?? product.priceCents)} · shown in {currency}</p>
          </div>
          <div>
            {product.variants.length > 1 && (
              <div>
                <Label htmlFor="variant">Option</Label>
                <select id="variant" className="form-control mt-2 w-full" value={selected?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)}>
                  {product.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.name} · {format(variant.priceCents)}</option>)}
                </select>
              </div>
            )}
            <div className="mt-4 flex gap-3">
              <Input className="w-24" aria-label="Quantity" type="number" min={1} max={selected?.stockMode === "made_to_order" ? 50 : selected?.availableQuantity || 1} value={quantity} onChange={(event) => setQuantity(Math.max(1, Number(event.target.value) || 1))} />
              <Button className="flex-1" size="lg" disabled={Boolean(unavailable)} onClick={add}>{unavailable ? "Currently unavailable" : "Add to Cart"}</Button>
            </div>
            <Button asChild variant="outline" size="lg" className="mt-3 w-full"><Link to={`/category/${product.categorySlug || ""}`}>View Similar Items</Link></Button>
            <p className="mt-3 text-xs text-muted-foreground">
              {selected?.stockMode === "made_to_order" ? `Made to order · estimated lead time ${selected.leadTimeDays ?? "to be confirmed"} days` : selected?.stockMode === "unique" ? "One-off piece · availability is reserved when an order is placed" : `${selected?.availableQuantity ?? 0} available`}
            </p>
            {shippingConfig.enabled && shippingZones.length > 0 && (
              <div className="delivery-estimate">
                <div className="delivery-estimate-heading">
                  <div><p className="detail-label">Estimated delivery</p><strong>{shippingEstimate ? `${shippingEstimate.totalMinDays}–${shippingEstimate.totalMaxDays} business days` : "Confirm destination"}</strong></div>
                  <select aria-label="Delivery region" className="form-control" value={selectedShippingZone?.id || ""} onChange={(event) => setShippingZoneId(event.target.value)}>
                    {shippingZones.map((zone) => <option key={zone.id} value={zone.id}>{zone.label}</option>)}
                  </select>
                </div>
                {shippingEstimate && (
                  <>
                    <p className="delivery-estimate-dates">{shippingDate(shippingEstimate.estimatedFrom)} – {shippingDate(shippingEstimate.estimatedTo)}</p>
                    <p>{shippingEstimate.preparationDays} preparation + {shippingEstimate.transitMinDays}–{shippingEstimate.transitMaxDays} transit + {shippingEstimate.bufferDays} fragile-packing buffer.</p>
                  </>
                )}
                <small>{shippingConfig.note}</small>
              </div>
            )}
            <div className="mt-5 bg-stone p-5 text-sm leading-6 text-muted-foreground">
              <ShieldCheck className="mb-3 h-5 w-5 text-walnut" />
              This first release records your order as awaiting payment. Citrinemarbles can confirm fragile-item shipping and payment details personally.
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function AboutPage() {
  const { settings } = useCurrency();
  usePageMeta({
    title: settings.about_seo_title || "About Citrinemarbles | Handcrafted Marble Décor Brand",
    description: settings.about_seo_description || "Learn about Citrinemarbles’ heritage in Udaipur and its mission to bring authentic marble craftsmanship worldwide.",
    image: safeAsset(settings.about_image, "/assets/slots/about.craftsmanship.jpg")
  });
  return (
    <>
      <section {...managedSection(settings, "about", "story", "site-container about-story-grid viewport-section", { height: "fit", spacing: "tight" })}>
        <div className="about-story-image">
          <img src={safeAsset(settings.about_image, "/assets/slots/about.craftsmanship.jpg")} alt="Udaipur artisan finishing a carved marble object by hand" className="h-full w-full object-cover" width={900} height={1125} />
        </div>
        <div className="about-story-copy">
          <p className="eyebrow">From Udaipur, Rajasthan</p>
          <h1 className="display-title mt-3">{settings.about_story_heading || "About Citrinemarbles"}</h1>
          <p>{settings.about_story_body || "Citrinemarbles is an online destination for premium handcrafted marble décor from Udaipur, Rajasthan — a city celebrated worldwide for its stone artistry and cultural heritage. With over 15 years of experience in the handicrafts industry, we bring together traditional craftsmanship and modern design to create marble products that elevate homes, workspaces, and gifting experiences."}</p>
          <p>Our mission is simple: to make authentic, high-quality marble handicrafts accessible to customers across India and the world.</p>
        </div>
      </section>
      <section {...managedSection(settings, "about", "principles", "viewport-section bg-stone", { height: "fit", spacing: "balanced" })}>
        <div className="site-container">
          <p className="eyebrow">What we stand for</p>
          <h2 className="section-title mt-3">{settings.about_principles_heading || "The principles behind every Citrinemarbles piece."}</h2>
          <div className="about-principles mt-8">
            {[
              ["Authenticity", settings.about_authenticity || "Genuine Makrana & Aravali marble"],
              ["Quality", settings.about_quality || "Strict finishing and durability checks"],
              ["Design", settings.about_design || "Timeless forms blending tradition and modernity"],
              ["Trust", settings.about_trust || "Built on a long-standing family legacy in handicrafts"]
            ].map(([title, copy]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section {...managedSection(settings, "about", "vision", "site-container about-vision-grid viewport-section viewport-section-inner", { height: "fit", spacing: "balanced" })}>
        <article>
          <p className="eyebrow">Our vision</p>
          <h2>{settings.about_vision_heading || "To become India’s most trusted online brand for handcrafted marble décor."}</h2>
          <p>{settings.about_vision_body || "Representing the artistry of Rajasthan on a global stage."}</p>
        </article>
      </section>
      <section {...managedSection(settings, "about", "values", "about-values viewport-section bg-stone", { height: "fit", spacing: "balanced" })}>
        <div className="site-container">
          <article>
            <p className="eyebrow">Our values</p>
            <h2>{settings.about_values_heading || "Craftsmanship · Transparency · Customer Satisfaction"}</h2>
            <p>{settings.about_values_body || "Ethical sourcing and long-term durability guide how we design, make, and serve."}</p>
          </article>
        </div>
      </section>
      <HeritageCraftsmanshipSection
        heading={settings.about_story_heading}
        body={settings.about_story_body}
        storyImage={safeAsset(settings.about_image, "/assets/slots/about.craftsmanship.jpg")}
      />
      <section {...managedSection(settings, "about", "closing", "about-closing viewport-section", { height: "fit", spacing: "balanced" })}>
        <div className="site-container text-center">
          <p>{settings.about_closing_text || "Citrinemarbles is where heritage meets modern living — bringing handcrafted marble creations from Udaipur’s artisans to homes around the world."}</p>
          <Button asChild variant="secondary" className="mt-6"><Link to="/craftsmanship">Explore our craftsmanship</Link></Button>
        </div>
      </section>
    </>
  );
}

export function CraftsmanshipPage() {
  const { settings } = useCurrency();
  const featured = useQuery({ queryKey: ["catalog", "craftsmanship-gallery"], queryFn: () => getCatalog({ featured: true }) });
  usePageMeta({
    title: settings.craft_seo_title || "Marble Craftsmanship of Udaipur | Citrinemarbles",
    description: settings.craft_seo_description || "Discover how Citrinemarbles artisans handcraft each marble piece with precision and heritage.",
    image: safeAsset(settings.craft_banner_image, "/assets/slots/about.craftsmanship.jpg")
  });
  const steps = [
    ["01", settings.craft_step_1_title || "Sourcing the Marble", settings.craft_step_1_body || "We use premium-quality marble from Makrana, Aravali, and other trusted regions known for purity, strength, and natural beauty."],
    ["02", settings.craft_step_2_title || "Hand-Carving & Shaping", settings.craft_step_2_body || "Each product is shaped by hand using traditional tools and techniques passed down through generations."],
    ["03", settings.craft_step_3_title || "Detailing & Finishing", settings.craft_step_3_body || "Fine detailing, polishing, and texturing create a smooth finish, refined edges, and long-lasting durability."],
    ["04", settings.craft_step_4_title || "Quality Inspection", settings.craft_step_4_body || "Every item undergoes material, finish, structural durability, and packaging safety checks before it leaves us."]
  ];
  const configuredInterval = Number(settings.craft_slider_interval_seconds || "8");
  const craftInterval = [5, 8, 10, 15, 30].includes(configuredInterval) ? configuredInterval : 8;
  const craftSlides = uniqueSlides([
    ...parseImageList(settings.craft_intro_gallery),
    {
      id: "craft-intro",
      src: safeAsset(settings.craft_intro_image, "/assets/slots/about.craftsmanship.jpg"),
      alt: "Skilled Udaipur artisan hand-finishing a marble creation"
    },
    {
      id: "craft-banner",
      src: safeAsset(settings.craft_banner_image, "/assets/slots/about.craftsmanship.jpg"),
      alt: "Tools and careful handwork used in Udaipur marble carving"
    },
    ...(featured.data?.products ?? []).filter((product) => product.coverImage).slice(0, 4).map((product) => ({
      id: `craft-product-${product.id}`,
      src: product.coverImage,
      alt: product.coverAlt || `${product.name} shaped and polished by hand`
    }))
  ]);
  return (
    <>
      <section {...managedSection(settings, "craftsmanship", "intro", "site-container craft-opening viewport-section", { height: "full", spacing: "tight" })}>
        <MediaSlider slides={craftSlides} className="craft-opening-image craft-opening-slider" label="Citrinemarbles craftsmanship" intervalSeconds={craftInterval} />
        <div className="craft-opening-copy">
          <p className="eyebrow">Craftsmanship</p>
          <h1 className="display-title mt-3">{settings.craft_intro_heading || "Our Craftsmanship"}</h1>
          <p>{settings.craft_intro_body || "At Citrinemarbles, craftsmanship is the soul of every creation. Each product is handcrafted by skilled artisans from Udaipur who have spent decades mastering the art of marble carving."}</p>
          <p>{settings.craft_intro_secondary || "Our artisans work with precision, patience, and passion — transforming raw marble into elegant décor, functional kitchenware, and meaningful gifting pieces."}</p>
        </div>
      </section>

      <section {...managedSection(settings, "craftsmanship", "process", "craft-process viewport-section bg-stone", { height: "fit", spacing: "balanced" })}>
        <div className="site-container">
          <p className="eyebrow">The Art of Marble Making</p>
          <div className="craft-process-heading">
            <h2 className="section-title">{settings.craft_process_heading || "Every piece passes through a meticulous process."}</h2>
            <p>{settings.craft_process_body || "Heritage techniques and careful innovation work together at every stage."}</p>
          </div>
          <div className="craft-process-grid">{steps.map(([number, title, copy]) => (
            <article key={number}><span className="eyebrow">{number}</span><h3>{title}</h3><p>{copy}</p></article>
          ))}</div>
        </div>
      </section>

      <section {...managedSection(settings, "craftsmanship", "values", "site-container craft-highlight viewport-section viewport-section-inner", { height: "fit", spacing: "balanced" })}>
        <article className="craft-values-panel">
          <p className="eyebrow">Why Our Craftsmanship Stands Out</p>
          <h2 className="section-title mt-3">{settings.craft_values_heading || "Made slowly, finished precisely."}</h2>
          <ul className="craft-values">
            <li>Skilled artisans with decades of experience</li>
            <li>100% handcrafted — no mass production</li>
            <li>Premium marble only</li>
            <li>Attention to detail in every curve and polish</li>
            <li>Designs that blend tradition with modern aesthetics</li>
          </ul>
        </article>
      </section>

      <section {...managedSection(settings, "craftsmanship", "worldwide", "craft-worldwide-banner viewport-section", { height: "balanced", spacing: "balanced", fullBleed: true })}>
        <img src={safeAsset(settings.craft_banner_image, "/assets/slots/about.craftsmanship.jpg")} alt="Artisan tools and patient handwork used in Udaipur marble carving" />
        <div className="site-container">
          <p className="eyebrow text-white/60">Crafted in Udaipur, Loved Worldwide</p>
          <h2>{settings.craft_worldwide_heading || "Rajasthan’s heritage, carried into homes around the world."}</h2>
          <p>{settings.craft_worldwide_body || "Udaipur is home to India’s finest marble artisans, and Citrinemarbles proudly represents their work. Each product carries the essence of Rajasthan’s heritage — making it not just décor, but a piece of art."}</p>
        </div>
      </section>

      <HeritageCraftsmanshipSection
        heading={settings.craft_intro_heading}
        body={settings.craft_intro_body}
        storyImage={safeAsset(settings.craft_intro_image, "/assets/slots/about.craftsmanship.jpg")}
      />
      <section {...managedSection(settings, "craftsmanship", "closing", "craft-closing viewport-section", { height: "fit", spacing: "balanced" })}>
        <div className="site-container text-center">
          <p className="eyebrow">A celebration of heritage</p>
          <h2>{settings.craft_closing_text || "Citrinemarbles’ craftsmanship celebrates heritage, artistry, and timeless design — bringing the beauty of marble from Udaipur’s workshops to homes across the world."}</h2>
          <Button asChild className="mt-7"><a href={safeHref(settings.craft_cta_link, "/shop")}>{settings.craft_cta_label || "Explore Collections"}</a></Button>
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  const { settings } = useCurrency();
  usePageMeta({
    title: settings.contact_seo_title || "Private Showroom & Bespoke Concierge | Citrinemarbles",
    description: settings.contact_seo_description || "Visit our Udaipur marble gallery or begin a bespoke architectural or gifting commission with Citrinemarbles."
  });
  return (
    <div {...managedSection(settings, "contact", "contact", "viewport-section", { height: "fit", spacing: "tight", fullBleed: true })}>
      <ContactConciergeView />
    </div>
  );
}

export function FaqPage() {
  const { settings } = useCurrency();
  usePageMeta({ title: "Frequently Asked Questions | Citrinemarbles", description: "Answers about Citrinemarbles marble products, natural variation, orders, delivery and care." });
  const defaultItems = [
    ["Will my piece look exactly like the photograph?", "Natural marble varies in veining, tone and small mineral markings. Product photographs show the design and typical character, while every finished object remains individual."],
    ["What does made to order mean?", "The piece is made after your order request. Its lead time appears on the product page and can be confirmed personally before payment."],
    ["When do I pay?", "In this first release, submitting checkout creates an order awaiting payment. Citrinemarbles then confirms shipping and payment details directly. Online payment can be activated in a later release."],
    ["How is international pricing shown?", "The administrator maintains one base price. The site suggests a display currency from your browser locale, lets you change it, and records the exchange rate used with your order."],
    ["How should marble be cleaned?", "Use a soft damp cloth and a mild pH-neutral cleaner. Avoid acids, abrasive cleaners and prolonged contact with strongly coloured liquids."],
    ["Can I request a bespoke piece?", "Use the contact form with your intended use, approximate dimensions and preferred style. Feasibility, lead time and price can then be discussed."]
  ];
  const managedItems = (settings.faq_items_content || "").split("\n").map((line) => line.split("|").map((part) => part.trim())).filter((item) => item.length >= 2 && item[0] && item[1]);
  const items = managedItems.length ? managedItems : defaultItems;
  return (
    <>
      <PageIntro page="faq" eyebrow="Frequently asked questions" title={settings.faq_heading || "The practical details."} copy={settings.faq_intro || "A starting guide to natural marble, ordering and caring for your pieces."} />
      <section {...managedSection(settings, "faq", "questions", "site-container max-w-4xl viewport-section viewport-section-inner", { height: "fit", spacing: "tight" })}><Accordion type="single" collapsible>{items.map(([question, answer], index) => (
        <AccordionItem value={`item-${index}`} key={question}><AccordionTrigger className="text-left font-display text-2xl">{question}</AccordionTrigger><AccordionContent className="max-w-3xl text-sm leading-7 text-muted-foreground">{answer}</AccordionContent></AccordionItem>
      ))}</Accordion></section>
    </>
  );
}

export function CareGuidePage() {
  const { settings } = useCurrency();
  usePageMeta({ title: "Marble Care Guide | Citrinemarbles", description: "Practical guidance for cleaning, protecting and living with natural marble home décor." });
  return (
    <>
      <PageIntro page="care" eyebrow="Marble care" title={settings.care_heading || "Live with it gently."} copy={settings.care_intro || "Marble is durable, but it is also porous and sensitive to acids. A few simple habits preserve its surface and character."} />
      <section {...managedSection(settings, "care", "guidance", "site-container viewport-section viewport-section-inner care-guide-grid", { height: "fit", spacing: "tight" })}>
        {[
          [Sparkles, settings.care_card_1_title || "Daily cleaning", settings.care_card_1_body || "Wipe with a soft damp cloth, then dry. Use only a mild pH-neutral cleaner when needed."],
          [ShieldCheck, settings.care_card_2_title || "Protect the surface", settings.care_card_2_body || "Avoid lemon, vinegar, harsh chemicals and abrasives. Wipe spills promptly and use coasters where appropriate."],
          [Gem, settings.care_card_3_title || "Accept the patina", settings.care_card_3_body || "Fine changes can develop with use. Natural variation and a gentle patina are part of stone’s long life."]
        ].map(([Icon, title, copy]) => <article key={String(title)} className="border border-walnut/20 p-8"><Icon className="h-6 w-6 text-walnut" /><h2 className="mt-8 font-display text-3xl">{String(title)}</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">{String(copy)}</p></article>)}
      </section>
    </>
  );
}

export function PolicyPage({ kind }: { kind: "shipping" | "terms" | "privacy" }) {
  const { settings } = useCurrency();
  const { openPreferences } = useAnalytics();
  const content = kind === "shipping" ? settings.shipping_returns_content : kind === "terms" ? settings.terms_content : settings.privacy_content;
  const title = kind === "shipping" ? "Shipping & Returns" : kind === "terms" ? "Terms & Conditions" : "Privacy Policy";
  const descriptions = {
    shipping: "Starter information about delivery, fragile-goods handling, returns and made-to-order items.",
    terms: "The starter terms for using the Citrinemarbles website and placing an order request.",
    privacy: "The starter privacy notice for account, order, newsletter and enquiry information."
  };
  usePageMeta({
    title: kind === "shipping" ? settings.shipping_seo_title || "Shipping & Returns Policy | Citrinemarbles" : `${title} | Citrinemarbles`,
    description: kind === "shipping" ? settings.shipping_seo_description || "Read our shipping and returns policy for safe delivery and easy refunds on handcrafted marble products." : descriptions[kind]
  });
  if (kind === "shipping") {
    const phoneDigits = (settings.contact_phone || "").replace(/\D/g, "");
    const whatsappUrl = settings.whatsapp_url?.startsWith("https://") ? settings.whatsapp_url : phoneDigits ? `https://wa.me/${phoneDigits}` : "";
    const shippingSections = [
      ["Shipping Policy", settings.shipping_policy_content || content || "Citrinemarbles prepares fragile marble pieces with protective, product-appropriate packaging. Delivery timelines and worldwide shipping quotations are confirmed according to destination, product weight, and order size."],
      ["Returns & Refunds", settings.returns_refunds_content || "Return eligibility, reporting timeframes, and the handling of damaged, customised, or made-to-order pieces must be confirmed in the final policy before accepting live payment."],
      ["Customer Support", settings.customer_support_content || "For delivery, damage, return, or order questions, contact Citrinemarbles using the details maintained by the administrator."]
    ];
    return (
      <>
        {shippingSections.map(([heading, copy], index) => (
          <section key={heading} {...managedSection(settings, "shipping", ["policy", "returns", "support"][index], `policy-section viewport-section ${index % 2 ? "bg-stone" : ""}`, { height: "fit", spacing: "balanced" })}>
            <div className="site-container max-w-4xl">
              <p className="eyebrow">Shipping &amp; Returns</p>
              {index === 0 ? <h1 className="display-title mt-3">{heading}</h1> : <h2 className="display-title mt-3">{heading}</h2>}
              <div className="policy-warning mt-6">Editable starter template — review the final terms for every market you serve before enabling live payment.</div>
              <div className="prose-copy mt-6 whitespace-pre-wrap">{copy}</div>
              {index === 2 && (
                <div className="mt-7 flex flex-wrap gap-4">
                  {settings.contact_email && <a className="text-link" href={`mailto:${settings.contact_email}`}>Email Citrinemarbles <ArrowRight className="h-4 w-4" /></a>}
                  {whatsappUrl && <a className="text-link" href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp Citrinemarbles <ArrowRight className="h-4 w-4" /></a>}
                  {!settings.contact_email && !whatsappUrl && <p className="text-sm text-muted-foreground">Contact details can be added in the administrator panel.</p>}
                </div>
              )}
            </div>
          </section>
        ))}
      </>
    );
  }
  return (
    <>
      <section {...managedSection(settings, kind, "intro", "page-intro viewport-section", { height: "fit", spacing: "tight" })}>
        <div className="site-container max-w-4xl text-center">
          <p className="eyebrow">Information</p>
          <h1 className="display-title mt-3">{title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">{descriptions[kind]}</p>
        </div>
      </section>
      <section {...managedSection(settings, kind, "content", "site-container max-w-4xl viewport-section viewport-section-inner", { height: "fit", spacing: "balanced" })}>
        <div className="policy-warning">Editable starter template — this content has not been represented as jurisdiction-specific legal advice. Review it before public launch.</div>
        <div className="prose-copy mt-8 whitespace-pre-wrap">{content || "The administrator can add this policy in Site settings."}</div>
        {kind === "privacy" && (
          <div className="analytics-privacy-note">
            <h2>First-party Website analytics</h2>
            <p>Citrinemarbles records anonymous page and shopping-step activity only after you allow analytics. The reports use anonymous visitor and session identifiers, country/region when supplied by the Website host, device type, referrer and campaign labels. Raw IP addresses, names, emails, addresses and form messages are not stored in analytics. Detailed events are retained for 13 months. This starter wording should be reviewed for the markets where Citrinemarbles operates.</p>
            <Button type="button" variant="outline" onClick={openPreferences}>Review privacy preferences</Button>
          </div>
        )}
      </section>
    </>
  );
}
