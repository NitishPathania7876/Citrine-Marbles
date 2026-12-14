import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gem,
  ShieldCheck,
  Sparkles,
  Star
} from "lucide-react";
import { motion } from "framer-motion";
import {
  BOUTIQUE_COLLECTIONS,
  BOUTIQUE_PRODUCTS,
  INSTAGRAM_GALLERY_ITEMS,
  SHOWCASE_IMAGES,
  VERIFIED_CUSTOMER_REVIEWS,
  mapBackendProductToBoutique
} from "@/lib/boutique-catalog";
import type { ProductSummary } from "@/lib/storefront";
import { LightBoutiqueProductCard } from "@/components/store/ProductCard";

const FADE_UP_VIEWPORT = { once: true, amount: 0.15 } as const;

export function LightHomeView({ backendProducts }: { backendProducts: ProductSummary[] }) {
  const [reviewIndex, setReviewIndex] = useState(0);

  // Combine curated signature items with any live backend products (deduped by name/slug)
  const mergedProducts = useMemo(() => {
    const existingSlugs = new Set(BOUTIQUE_PRODUCTS.map((item) => item.slug));
    const extras = backendProducts
      .filter((item) => !existingSlugs.has(item.slug))
      .map(mapBackendProductToBoutique);
    return [...BOUTIQUE_PRODUCTS, ...extras];
  }, [backendProducts]);

  const bestSellers = useMemo(
    () => mergedProducts.filter((item) => item.isBestSeller).slice(0, 8),
    [mergedProducts]
  );

  const bowlSpotlight = useMemo(
    () =>
      mergedProducts
        .filter((item) => item.categorySlug === "handcrafted-marble-bowls")
        .slice(0, 4),
    [mergedProducts]
  );

  const basinSpotlight = useMemo(
    () =>
      mergedProducts
        .filter((item) => item.categorySlug === "marble-wash-basins")
        .slice(0, 4),
    [mergedProducts]
  );

  const activeReview = VERIFIED_CUSTOMER_REVIEWS[reviewIndex] ?? VERIFIED_CUSTOMER_REVIEWS[0];
  const prevReview = () =>
    setReviewIndex((cur) => (cur - 1 + VERIFIED_CUSTOMER_REVIEWS.length) % VERIFIED_CUSTOMER_REVIEWS.length);
  const nextReview = () =>
    setReviewIndex((cur) => (cur + 1) % VERIFIED_CUSTOMER_REVIEWS.length);

  return (
    <div className="bg-[#FFFFFF] text-[#222222]">
      {/* HERO BANNER — Bright Sunlit Interior + Minimal Soft-Charcoal Serif Overlay */}
      <section className="relative overflow-hidden bg-[#F8F5F0]">
        <div className="relative min-h-[540px] sm:min-h-[620px] lg:min-h-[680px] flex items-center">
          <img
            src={SHOWCASE_IMAGES.hero}
            alt="Sunlit luxury living room featuring handcrafted white Makrana marble decor"
            className="absolute inset-0 h-full w-full object-cover object-center"
            width={1600}
            height={900}
            loading="eager"
          />
          {/* Light airy alabaster gradient veil so dark charcoal typography stays crisp */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#FFFFFF]/92 via-[#FFFFFF]/78 to-[#FFFFFF]/15 sm:via-[#FFFFFF]/65"
          />

          <div className="site-container relative z-[2] py-16 md:py-24">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-xl"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B72]">
                Udaipur Handcrafted Stone Atelier
              </p>
              <h1 className="mt-4 font-display text-4xl font-normal leading-[1.06] tracking-[-0.015em] text-[#222222] sm:text-5xl lg:text-[4rem]">
                Timeless Handcrafted Marble for Modern Homes
              </h1>
              <p className="mt-5 max-w-lg text-sm leading-7 text-[#6E6A64] sm:text-base">
                Carved from single-block Makrana, Italian Carrara, and Aravali onyx in Udaipur.
                Sculptural bowls, scalloped wash basins, and heirloom gifts delivered Pan-India with a
                100% breakage-free guarantee.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2.5 bg-[#B89B72] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A6885E]"
                >
                  Explore Collection
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/gifts"
                  className="inline-flex items-center gap-2 border border-[#222222]/25 bg-white/85 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#222222] backdrop-blur-sm transition-colors hover:border-[#B89B72] hover:text-[#B89B72]"
                >
                  The Gifts Shop
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 1 — BEST SELLERS (8 Signature Items in 4-Column Grid) */}
      <section className="bg-[#FFFFFF] py-16 md:py-24">
        <div className="site-container">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={FADE_UP_VIEWPORT}
            transition={{ duration: 0.55 }}
            className="flex flex-col justify-between gap-4 border-b border-[#EFEAE1] pb-6 sm:flex-row sm:items-end"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
                Signature Icons
              </p>
              <h2 className="mt-2 font-display text-3xl text-[#222222] sm:text-4xl md:text-5xl">
                Best Sellers
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#6E6A64]">
                Our most coveted carved marble bowls, scalloped wash basins, and sacred urlis in studio-lit Makrana &amp; Onyx.
              </p>
            </div>
            <Link
              to="/best-sellers"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#222222] transition-colors hover:text-[#B89B72]"
            >
              View All Best Sellers
              <ArrowRight className="h-3.5 w-3.5 text-[#B89B72]" />
            </Link>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((product) => (
              <LightBoutiqueProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2 — SHOP BY COLLECTION (Visual Category Cards on Warm Ivory) */}
      <section className="bg-[#F8F5F0] py-16 md:py-24">
        <div className="site-container">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={FADE_UP_VIEWPORT}
            transition={{ duration: 0.55 }}
            className="text-center max-w-2xl mx-auto"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
              Curated Categories
            </p>
            <h2 className="mt-2 font-display text-3xl text-[#222222] sm:text-4xl md:text-5xl">
              Shop by Collection
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#6E6A64]">
              Natural marble objects and architectural stone fixtures crafted for sunlit tables, powder rooms, and memorable celebrations.
            </p>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BOUTIQUE_COLLECTIONS.slice(0, 6).map((collection) => (
              <Link
                key={collection.slug}
                to={
                  collection.slug === "wedding-trousseau-gifts"
                    ? "/gifts"
                    : `/category/${collection.routeSlug}`
                }
                className="light-collection-card group flex flex-col bg-white"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EFECE6]">
                  <img
                    src={collection.image}
                    alt={collection.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="font-display text-2xl text-[#222222] transition-colors group-hover:text-[#B89B72]">
                      {collection.shortTitle}
                    </h3>
                    <p className="mt-2 text-xs leading-6 text-[#6E6A64]">
                      {collection.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B89B72]">
                    Explore Category
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3 — BRAND CRAFTSMANSHIP BANNER ("Handcrafted Indian Stone Artistry for Modern Spaces") */}
      <section className="bg-[#FFFFFF] py-16 md:py-24">
        <div className="site-container">
          <div className="grid items-center gap-10 bg-[#F8F5F0] p-6 sm:p-10 lg:grid-cols-[0.95fr_1.05fr] lg:p-14 border border-[#EBE3D6]">
            <div className="overflow-hidden aspect-[4/5] bg-white">
              <img
                src={SHOWCASE_IMAGES.atelier}
                alt="Udaipur master artisan hand-polishing solid Makrana white marble"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
                Our Craftsmanship Promise
              </p>
              <h2 className="mt-3 font-display text-3xl leading-[1.1] text-[#222222] sm:text-4xl md:text-5xl">
                Handcrafted Indian Stone Artistry for Modern Spaces
              </h2>
              <p className="mt-5 text-sm leading-7 text-[#6E6A64] sm:text-base">
                Every Citrine Marbles piece begins inside storied Rajasthan quarries — shaped slowly
                on traditional lathes in Udaipur without resin casting or synthetic fillers, so each
                vein remains unmistakably one of one.
              </p>

              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                {[
                  {
                    icon: ShieldCheck,
                    title: "Ethical Quarry Sourcing",
                    copy: "Hand-selected Makrana Albeta, Carrara, and Aravali Onyx blocks."
                  },
                  {
                    icon: Sparkles,
                    title: "Rajasthani Hand-Carving",
                    copy: "Flutes, petals & Parchin Kari details carved by Udaipur artisans."
                  },
                  {
                    icon: Gem,
                    title: "Single-Piece Exclusivity",
                    copy: "Zero mass-production — natural mineral veining ensures rarity."
                  },
                  {
                    icon: Award,
                    title: "Mirror-Finish Polishing",
                    copy: "Multi-stage diamond honing & food-safe hydrophobic sealing."
                  }
                ].map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div key={pillar.title} className="bg-white p-4 border border-[#EFEAE1]">
                      <Icon className="h-5 w-5 text-[#B89B72]" />
                      <h3 className="mt-2.5 font-display text-xl text-[#222222]">{pillar.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-[#6E6A64]">{pillar.copy}</p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 bg-[#B89B72] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A6885E]"
                >
                  Read Our Story
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/craftsmanship"
                  className="inline-flex items-center gap-2 border border-[#D9D0C3] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#222222] hover:border-[#B89B72]"
                >
                  Process &amp; Quality
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 — FEATURED CATEGORY SPOTLIGHTS (Bowls + Wash Basins) */}
      <section className="bg-[#FFFFFF] pb-16 md:pb-24 space-y-16 md:space-y-20">
        {/* Row 1: Handcrafted Marble Bowls */}
        <div className="site-container">
          <div className="flex flex-col justify-between gap-4 border-b border-[#EFEAE1] pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
                Category Spotlight
              </p>
              <h2 className="mt-1.5 font-display text-3xl text-[#222222] sm:text-4xl">
                Handcrafted Marble Bowls
              </h2>
            </div>
            <Link
              to="/category/bowls"
              className="inline-flex items-center gap-2 border border-[#B89B72] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#222222] transition-colors hover:bg-[#B89B72] hover:text-white"
            >
              View All Bowls
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {bowlSpotlight.map((product) => (
              <LightBoutiqueProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>

        {/* Row 2: Carved Marble Wash Basins */}
        <div className="site-container">
          <div className="flex flex-col justify-between gap-4 border-b border-[#EFEAE1] pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
                Architectural Stone Bath
              </p>
              <h2 className="mt-1.5 font-display text-3xl text-[#222222] sm:text-4xl">
                Carved Marble Wash Basins
              </h2>
            </div>
            <Link
              to="/category/marble-wash-basins"
              className="inline-flex items-center gap-2 border border-[#B89B72] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#222222] transition-colors hover:bg-[#B89B72] hover:text-white"
            >
              View All Basins
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {basinSpotlight.map((product) => (
              <LightBoutiqueProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5 — SOCIAL & VERIFIED CUSTOMER REVIEWS ("Luxury Decor, Thoughtfully Curated") */}
      <section className="bg-[#F8F5F0] py-16 md:py-24">
        <div className="site-container">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
              In Real Homes &amp; Mandirs
            </p>
            <h2 className="mt-2 font-display text-3xl text-[#222222] sm:text-4xl md:text-5xl">
              Luxury Decor, Thoughtfully Curated
            </h2>
            <p className="mt-3 text-sm text-[#6E6A64]">
              Styled by homeowners, interior architects, and wedding hosts across Mumbai, Delhi, Udaipur &amp; Bengaluru.
            </p>
          </div>

          {/* 6-Tile Instagram Lifestyle Grid */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {INSTAGRAM_GALLERY_ITEMS.map((tile) => (
              <Link
                key={tile.id}
                to="/shop"
                className="group relative aspect-square overflow-hidden bg-white"
              >
                <img
                  src={tile.image}
                  alt={tile.caption}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#222222]/65 via-transparent to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <Camera className="h-4 w-4 text-white mb-1" />
                  <p className="text-[11px] leading-snug text-white">{tile.caption}</p>
                </div>
              </Link>
            ))}
          </div>

          {/* 4.8/5 Verified Customer Photo Review Carousel */}
          <div className="mt-12 bg-white border border-[#EBE3D6] p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0EAE0] pb-5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-0.5 text-[#B89B72]" aria-label="4.8 out of 5 stars">
                  {Array.from({ length: 5 }, (_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-[#B89B72]" />
                  ))}
                </div>
                <span className="text-sm font-semibold text-[#222222]">
                  4.8 / 5 Verified Buyer Rating
                </span>
                <span className="hidden text-xs text-[#6E6A64] sm:inline">
                  · Breakage-Free Delivery Across 400+ Homes
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prevReview}
                  aria-label="Previous customer review"
                  className="grid h-9 w-9 place-items-center border border-[#E2DAD0] text-[#222222] hover:border-[#B89B72] hover:text-[#B89B72]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs text-[#6E6A64] px-1">
                  {reviewIndex + 1} / {VERIFIED_CUSTOMER_REVIEWS.length}
                </span>
                <button
                  type="button"
                  onClick={nextReview}
                  aria-label="Next customer review"
                  className="grid h-9 w-9 place-items-center border border-[#E2DAD0] text-[#222222] hover:border-[#B89B72] hover:text-[#B89B72]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-6 grid items-center gap-8 md:grid-cols-[0.42fr_0.58fr]">
              <div className="aspect-[4/3] overflow-hidden bg-[#F8F5F0]">
                <img
                  src={activeReview.image}
                  alt={`${activeReview.productPurchased} photographed in buyer home`}
                  className="h-full w-full object-cover"
                />
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 bg-[#F8F5F0] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B89B72]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {activeReview.verifiedLabel}
                </span>
                <blockquote className="mt-4 font-display text-2xl leading-snug text-[#222222] sm:text-3xl">
                  “{activeReview.quote}”
                </blockquote>
                <div className="mt-5 text-sm">
                  <p className="font-semibold text-[#222222]">{activeReview.customerName}</p>
                  <p className="text-xs text-[#6E6A64]">
                    {activeReview.city} · Purchased {activeReview.productPurchased}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
