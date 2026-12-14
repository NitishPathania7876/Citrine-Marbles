import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  ZoomIn
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion";
import {
  BOUTIQUE_COLLECTIONS,
  BOUTIQUE_PRODUCTS,
  buildConciergeWhatsappLink,
  formatInr,
  mapBackendProductToBoutique,
  type BoutiqueCollectionSlug,
  type BoutiqueProduct,
  type FinishFilter,
  type StoneColorFilter
} from "@/lib/boutique-catalog";
import type { Product, ProductSummary } from "@/lib/storefront";
import { useCartDrawer } from "./CartDrawerProvider";
import { useCurrency } from "./CurrencyProvider";
import { LightBoutiqueProductCard } from "./ProductCard";

const STONE_COLOR_OPTIONS: StoneColorFilter[] = [
  "White Makrana",
  "Black Marquina",
  "Green Onyx",
  "Pink Marble"
];

const FINISH_OPTIONS: FinishFilter[] = ["Polished", "Honed", "Fluted"];

const PRICE_RANGES = [
  { id: "all", label: "All Prices" },
  { id: "under-3000", label: "Under ₹3,000" },
  { id: "3000-8000", label: "₹3,000 – ₹8,000" },
  { id: "8000-20000", label: "₹8,000 – ₹20,000" },
  { id: "20000-plus", label: "₹20,000+" }
] as const;

type PriceRangeId = (typeof PRICE_RANGES)[number]["id"];
type SortMode = "featured" | "price-asc" | "price-desc" | "name-asc";

const ROUTE_SLUG_TO_COLLECTION: Record<string, BoutiqueCollectionSlug> = {
  "marble-wash-basins": "marble-wash-basins",
  bowls: "handcrafted-marble-bowls",
  "handcrafted-marble-bowls": "handcrafted-marble-bowls",
  "decorative-trays": "marble-decorative-trays",
  "marble-decorative-trays": "marble-decorative-trays",
  serveware: "marble-decorative-trays",
  "plates-catchalls": "marble-decorative-trays",
  "bath-accessories": "marble-bathroom-sets",
  "marble-bathroom-sets": "marble-bathroom-sets",
  "mandir-urli-decor": "mandir-urli-decor",
  "candle-holders": "mandir-urli-decor",
  "marble-pooja-essentials": "mandir-urli-decor",
  "architectural-marble-slabs": "architectural-marble-slabs",
  "wedding-event-gifts": "wedding-trousseau-gifts",
  "wedding-trousseau-gifts": "wedding-trousseau-gifts",
  "marble-gifts-corporate": "wedding-trousseau-gifts"
};

export function LightCollectionView({
  backendProducts,
  forcedBestSellers = false
}: {
  backendProducts: ProductSummary[];
  forcedBestSellers?: boolean;
}) {
  const { slug = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const mappedRouteCategory: BoutiqueCollectionSlug | "all" = slug
    ? ROUTE_SLUG_TO_COLLECTION[slug] ?? "all"
    : ((searchParams.get("category") as BoutiqueCollectionSlug | null) || "all");

  const [selectedCategory, setSelectedCategory] = useState<BoutiqueCollectionSlug | "all">(
    mappedRouteCategory
  );
  const [selectedColor, setSelectedColor] = useState<StoneColorFilter | "all">("all");
  const [selectedFinish, setSelectedFinish] = useState<FinishFilter | "all">("all");
  const [priceRange, setPriceRange] = useState<PriceRangeId>("all");
  const [sortBy, setSortBy] = useState<SortMode>("featured");
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [filtersOpenMobile, setFiltersOpenMobile] = useState(false);

  useEffect(() => {
    setSelectedCategory(
      slug
        ? ROUTE_SLUG_TO_COLLECTION[slug] ?? "all"
        : ((searchParams.get("category") as BoutiqueCollectionSlug | null) || "all")
    );
  }, [slug, searchParams]);

  useEffect(() => {
    setSearchQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  const allProducts = useMemo(() => {
    const existingSlugs = new Set(BOUTIQUE_PRODUCTS.map((item) => item.slug));
    const extras = backendProducts
      .filter((item) => !existingSlugs.has(item.slug))
      .map(mapBackendProductToBoutique);
    return [...BOUTIQUE_PRODUCTS, ...extras];
  }, [backendProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allProducts.filter((item) => {
      if (forcedBestSellers && !item.isBestSeller) return false;
      if (selectedCategory !== "all" && item.categorySlug !== selectedCategory) return false;
      if (selectedColor !== "all" && item.stoneColor !== selectedColor) return false;
      if (selectedFinish !== "all" && item.finish !== selectedFinish) return false;

      if (priceRange === "under-3000" && item.salePriceInr > 3000) return false;
      if (priceRange === "3000-8000" && (item.salePriceInr < 3000 || item.salePriceInr > 8000)) return false;
      if (priceRange === "8000-20000" && (item.salePriceInr < 8000 || item.salePriceInr > 20000)) return false;
      if (priceRange === "20000-plus" && item.salePriceInr < 20000) return false;

      if (q) {
        const hay = `${item.name} ${item.categoryLabel} ${item.stoneColor} ${item.finish} ${item.subtitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.salePriceInr - b.salePriceInr);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.salePriceInr - a.salePriceInr);
    }
    if (sortBy === "name-asc") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [
    allProducts,
    forcedBestSellers,
    priceRange,
    searchQuery,
    selectedCategory,
    selectedColor,
    selectedFinish,
    sortBy
  ]);

  const activeCollectionMeta = BOUTIQUE_COLLECTIONS.find((c) => c.slug === selectedCategory);
  const pageTitle = forcedBestSellers
    ? "Signature Best Sellers"
    : activeCollectionMeta?.title || "Shop All Collections";
  const pageSubtitle = forcedBestSellers
    ? "Our highest-rated handcrafted marble pieces crafted in Makrana white, emerald onyx, and Nero Marquina."
    : activeCollectionMeta?.description ||
      "Browse single-block marble wash basins, fluted decor bowls, decorative trays, bathroom sets, and bespoke temple pieces.";

  const resetAllFilters = () => {
    setSelectedCategory("all");
    setSelectedColor("all");
    setSelectedFinish("all");
    setPriceRange("all");
    setSearchQuery("");
    setSortBy("featured");
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="bg-[#FFFFFF] text-[#222222] w-full max-w-full">
      {/* Bright Ivory Editorial Header */}
      <section className="border-b border-[#EFEAE1] bg-[#F8F5F0] py-10 sm:py-12 md:py-16">
        <div className="site-container text-center max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
            Citrine Marbles Boutique
          </p>
          <h1 className="mt-2 font-display text-[clamp(1.85rem,4.4vw,3.75rem)] leading-tight text-[#222222]">
            {pageTitle}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 sm:leading-7 text-[#6E6A64] sm:text-base">
            {pageSubtitle}
          </p>
        </div>
      </section>

      {/* Main Collection Layout */}
      <section className="site-container py-8 sm:py-10 md:py-14">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-[#EFEAE1] pb-4 sm:pb-5">
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3">
            <button
              type="button"
              onClick={() => setFiltersOpenMobile((cur) => !cur)}
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#E2DAD0] bg-[#F8F5F0] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#222222] lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#B89B72]" />
              {filtersOpenMobile ? "Hide Filters" : "Show Filters"}
            </button>

            <span className="text-xs font-medium text-[#6E6A64]">
              Showing <strong className="text-[#222222]">{filteredProducts.length}</strong> pieces
            </span>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="flex min-h-[44px] items-center gap-2 border border-[#E2DAD0] bg-white px-3">
              <Search className="h-4 w-4 shrink-0 text-[#6E6A64]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Filter by keyword..."
                aria-label="Filter collection products"
                className="min-h-[40px] w-full sm:w-44 bg-transparent text-xs text-[#222222] outline-none placeholder:text-[#6E6A64]"
              />
            </div>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortMode)}
              className="min-h-[44px] border border-[#E2DAD0] bg-white px-3 py-2 text-xs font-medium text-[#222222] outline-none focus:border-[#B89B72]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Alphabetical: A–Z</option>
            </select>
          </div>
        </div>

        <div className="mt-6 sm:mt-8 grid gap-8 lg:grid-cols-[260px_1fr] lg:items-start">
          {/* Sidebar Filter Panel */}
          <aside
            className={`${
              filtersOpenMobile ? "block" : "hidden"
            } lg:block space-y-6 border border-[#EFEAE1] bg-[#FAF8F4] p-4 sm:p-5`}
            aria-label="Collection filters"
          >
            <div className="flex items-center justify-between border-b border-[#E8E1D7] pb-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#222222]">
                Refine Collection
              </span>
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex min-h-[44px] items-center gap-1 px-2 text-[11px] font-medium text-[#B89B72] hover:text-[#222222]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            {/* Category Filter */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E6A64] mb-2">
                Category
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`flex min-h-[44px] w-full items-center text-left px-3 py-2 text-xs transition-colors ${
                    selectedCategory === "all"
                      ? "bg-[#B89B72] font-semibold text-white"
                      : "text-[#222222] hover:bg-[#EFECE6]"
                  }`}
                >
                  All Categories
                </button>
                {BOUTIQUE_COLLECTIONS.map((col) => (
                  <button
                    key={col.slug}
                    type="button"
                    onClick={() => setSelectedCategory(col.slug)}
                    className={`flex min-h-[44px] w-full items-center text-left px-3 py-2 text-xs transition-colors ${
                      selectedCategory === col.slug
                        ? "bg-[#B89B72] font-semibold text-white"
                        : "text-[#222222] hover:bg-[#EFECE6]"
                    }`}
                  >
                    {col.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Stone Color Filter */}
            <div className="border-t border-[#E8E1D7] pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E6A64] mb-2.5">
                Stone Color
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedColor("all")}
                  className={`min-h-[44px] border px-3 py-2 text-xs ${
                    selectedColor === "all"
                      ? "border-[#222222] bg-[#222222] text-white"
                      : "border-[#E2DAD0] bg-white text-[#222222]"
                  }`}
                >
                  All
                </button>
                {STONE_COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`min-h-[44px] border px-3 py-2 text-xs transition-colors ${
                      selectedColor === color
                        ? "border-[#B89B72] bg-[#B89B72] text-white"
                        : "border-[#E2DAD0] bg-white text-[#222222] hover:border-[#B89B72]"
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>

            {/* Finish Filter */}
            <div className="border-t border-[#E8E1D7] pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E6A64] mb-2.5">
                Surface Finish
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedFinish("all")}
                  className={`min-h-[44px] border px-3 py-2 text-xs ${
                    selectedFinish === "all"
                      ? "border-[#222222] bg-[#222222] text-white"
                      : "border-[#E2DAD0] bg-white text-[#222222]"
                  }`}
                >
                  All
                </button>
                {FINISH_OPTIONS.map((finish) => (
                  <button
                    key={finish}
                    type="button"
                    onClick={() => setSelectedFinish(finish)}
                    className={`min-h-[44px] border px-3 py-2 text-xs transition-colors ${
                      selectedFinish === finish
                        ? "border-[#B89B72] bg-[#B89B72] text-white"
                        : "border-[#E2DAD0] bg-white text-[#222222] hover:border-[#B89B72]"
                    }`}
                  >
                    {finish}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Filter */}
            <div className="border-t border-[#E8E1D7] pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E6A64] mb-2">
                Price Range (INR)
              </p>
              <div className="space-y-1">
                {PRICE_RANGES.map((range) => (
                  <button
                    key={range.id}
                    type="button"
                    onClick={() => setPriceRange(range.id)}
                    className={`flex min-h-[44px] w-full items-center text-left px-3 py-2 text-xs transition-colors ${
                      priceRange === range.id
                        ? "bg-[#B89B72] font-semibold text-white"
                        : "text-[#222222] hover:bg-[#EFECE6]"
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Filtered Product Grid: 2 cols mobile, 3 cols tablet/desktop */}
          <div className="min-w-0">
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:gap-6">
                {filteredProducts.map((product) => (
                  <LightBoutiqueProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="border border-[#EFEAE1] bg-[#F8F5F0] p-8 sm:p-12 text-center">
                <h2 className="font-display text-2xl sm:text-3xl text-[#222222]">
                  No pieces match your current filters
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#6E6A64]">
                  Try clearing one or more filters — or message our Udaipur concierge to commission a custom stone color or size.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-6 inline-flex min-h-[44px] items-center justify-center bg-[#B89B72] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A6885E]"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export function LightProductDetailView({
  backendProduct,
  allBackendProducts
}: {
  backendProduct?: Product;
  allBackendProducts: ProductSummary[];
}) {
  const { slug = "" } = useParams();
  const { settings } = useCurrency();
  const { addItem } = useCartDrawer();

  const resolvedProduct: BoutiqueProduct | undefined = useMemo(() => {
    const curated = BOUTIQUE_PRODUCTS.find((item) => item.slug === slug);
    if (curated) {
      return curated;
    }
    if (backendProduct) {
      const mapped = mapBackendProductToBoutique(backendProduct);
      const gallery =
        backendProduct.images.length > 0
          ? backendProduct.images.map((img, i) => ({
              src: img.url || mapped.primaryImage,
              alt: img.altText || backendProduct.name,
              label: `Angle ${i + 1}`
            }))
          : mapped.gallery;
      const variants =
        backendProduct.variants.length > 0
          ? backendProduct.variants.map((variant) => ({
              id: variant.id,
              label: variant.name,
              size: variant.name,
              finish: mapped.finish,
              priceInr: Math.max(1250, Math.round((variant.priceCents / 100) * 32)),
              compareAtInr: variant.compareAtPriceCents
                ? Math.max(1500, Math.round((variant.compareAtPriceCents / 100) * 32))
                : Math.round(Math.max(1250, (variant.priceCents / 100) * 32) * 1.24)
            }))
          : mapped.variants;
      return {
        ...mapped,
        gallery,
        variants
      };
    }
    return undefined;
  }, [backendProduct, slug]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setActiveImageIdx(0);
    setZoomed(false);
    setSelectedVariantId("");
    setQuantity(1);
  }, [slug]);

  const youMayAlsoLike = useMemo(() => {
    const existing = BOUTIQUE_PRODUCTS.filter((item) => item.slug !== slug);
    const extras = allBackendProducts
      .filter((item) => item.slug !== slug && !BOUTIQUE_PRODUCTS.some((b) => b.slug === item.slug))
      .map(mapBackendProductToBoutique);
    return [...existing, ...extras].slice(0, 4);
  }, [allBackendProducts, slug]);

  if (!resolvedProduct) {
    return (
      <section className="site-container py-20 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89B72]">
          Citrine Marbles Collection
        </p>
        <h1 className="mt-3 font-display text-4xl text-[#222222]">Creation Not Found</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-[#6E6A64]">
          This piece may have moved or been archived. Explore our complete handcrafted collection below.
        </p>
        <Link
          to="/shop"
          className="mt-7 inline-flex min-h-[44px] items-center gap-2 bg-[#B89B72] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white"
        >
          Browse Shop All
        </Link>
      </section>
    );
  }

  const activeVariant =
    resolvedProduct.variants.find((v) => v.id === selectedVariantId) ??
    resolvedProduct.variants[0];

  const activeImage =
    resolvedProduct.gallery[activeImageIdx] ?? resolvedProduct.gallery[0];

  const whatsappHref = buildConciergeWhatsappLink(
    settings,
    `Hello Citrine Marbles, I would like to order ${resolvedProduct.name} (${activeVariant.label}) × ${quantity} (${formatInr(activeVariant.priceInr * quantity)}).`
  );

  const handleAddToCart = async () => {
    const matchingBackendVariant = backendProduct?.variants.find(
      (v) => v.id === activeVariant.id
    ) ?? backendProduct?.variants[0];

    await addItem({
      productSlug: resolvedProduct.slug,
      name: resolvedProduct.name,
      variantLabel: activeVariant.label,
      image: activeImage.src,
      unitPriceInr: activeVariant.priceInr,
      quantity,
      backendVariantId: matchingBackendVariant?.id
    });
  };

  return (
    <div className="bg-[#FFFFFF] text-[#222222] w-full max-w-full">
      {/* Breadcrumb Bar */}
      <div className="border-b border-[#EFEAE1] bg-[#FAF8F4] py-2.5">
        <div className="site-container flex flex-wrap items-center gap-2 text-xs text-[#6E6A64]">
          <Link to="/" className="inline-flex min-h-[36px] items-center hover:text-[#222222]">Home</Link>
          <span>/</span>
          <Link to="/shop" className="inline-flex min-h-[36px] items-center hover:text-[#222222]">Shop All</Link>
          <span>/</span>
          <span className="text-[#222222] font-medium truncate max-w-[220px] sm:max-w-none">{resolvedProduct.name}</span>
        </div>
      </div>

      {/* Main Single-Column Mobile -> Two-Column Desktop Product Layout */}
      <section className="site-container py-8 sm:py-10 md:py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-12">
          {/* LEFT / TOP: 100% Width Zoomable Multi-Angle Gallery */}
          <div className="space-y-3 sm:space-y-4 w-full min-w-0">
            <div className="relative aspect-[4/5] w-full overflow-hidden border border-[#EFEAE1] bg-[#F8F5F0]">
              <img
                src={activeImage.src}
                alt={activeImage.alt}
                onClick={() => setZoomed((z) => !z)}
                className={`h-full w-full object-cover cursor-zoom-in transition-transform duration-500 ${
                  zoomed ? "scale-150 cursor-zoom-out" : "hover:scale-105"
                }`}
              />
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? "Reset zoom" : "Zoom product image"}
                className="absolute right-3 top-3 sm:right-4 sm:top-4 inline-flex min-h-[44px] items-center gap-1.5 border border-[#E8E1D7] bg-white/90 px-3 py-2 text-[11px] font-medium text-[#222222] backdrop-blur-sm hover:border-[#B89B72]"
              >
                <ZoomIn className="h-3.5 w-3.5 text-[#B89B72]" />
                {zoomed ? "Reset" : "Zoom"}
              </button>

              {resolvedProduct.gallery.length > 1 && (
                <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIdx(
                        (i) => (i - 1 + resolvedProduct.gallery.length) % resolvedProduct.gallery.length
                      )
                    }
                    aria-label="Previous angle"
                    className="grid h-11 w-11 place-items-center bg-white/90 border border-[#E8E1D7] text-[#222222] hover:border-[#B89B72]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIdx((i) => (i + 1) % resolvedProduct.gallery.length)
                    }
                    aria-label="Next angle"
                    className="grid h-11 w-11 place-items-center bg-white/90 border border-[#E8E1D7] text-[#222222] hover:border-[#B89B72]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {resolvedProduct.gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
                {resolvedProduct.gallery.map((img, idx) => (
                  <button
                    key={`${img.label}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveImageIdx(idx);
                      setZoomed(false);
                    }}
                    className={`aspect-square min-h-[48px] overflow-hidden border bg-[#F8F5F0] transition-all ${
                      activeImageIdx === idx
                        ? "border-[#B89B72] ring-1 ring-[#B89B72]"
                        : "border-[#EFEAE1] opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img src={img.src} alt={img.alt} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT / BOTTOM: Details, INR Pricing, Variant Pills, Full-Width CTAs */}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89B72]">
              {resolvedProduct.categoryLabel} · {resolvedProduct.stoneColor}
            </p>
            <h1 className="mt-2 font-display text-[clamp(1.85rem,4.2vw,3.15rem)] leading-tight text-[#222222]">
              {resolvedProduct.name}
            </h1>
            <p className="mt-3 text-sm leading-7 text-[#6E6A64] sm:text-base">
              {resolvedProduct.description}
            </p>

            {/* INR Regular vs Sale Price */}
            <div className="mt-5 sm:mt-6 flex flex-wrap items-baseline gap-2.5 sm:gap-3 border-y border-[#EFEAE1] py-4">
              <span className="text-2xl font-semibold text-[#222222]">
                {formatInr(activeVariant.priceInr)}
              </span>
              {activeVariant.compareAtInr > activeVariant.priceInr && (
                <>
                  <span className="text-base text-[#6E6A64] line-through">
                    {formatInr(activeVariant.compareAtInr)}
                  </span>
                  <span className="light-sale-pill">
                    Save {formatInr(activeVariant.compareAtInr - activeVariant.priceInr)}
                  </span>
                </>
              )}
              <span className="w-full sm:w-auto sm:ml-auto text-xs text-[#6E6A64]">
                Inclusive of safe wooden crate packing
              </span>
            </div>

            {/* Size / Finish Variant Pills */}
            <div className="mt-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#222222]">
                Select Size &amp; Finish
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {resolvedProduct.variants.map((variant) => {
                  const isSelected = variant.id === activeVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`min-h-[44px] border px-4 py-2 text-xs font-medium transition-colors ${
                        isSelected
                          ? "border-[#B89B72] bg-[#B89B72] text-white"
                          : "border-[#E2DAD0] bg-[#FAF8F4] text-[#222222] hover:border-[#B89B72]"
                      }`}
                    >
                      {variant.label} · {formatInr(variant.priceInr)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Full-width Mobile-Friendly Quantity & Primary CTAs */}
            <div className="mt-7 space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="inline-flex h-12 items-center justify-between border border-[#E2DAD0] bg-white sm:justify-start">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="grid h-12 w-12 place-items-center text-[#222222] hover:bg-[#F8F5F0]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center text-sm font-medium">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                    aria-label="Increase quantity"
                    className="grid h-12 w-12 place-items-center text-[#222222] hover:bg-[#F8F5F0]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex min-h-[48px] w-full flex-1 items-center justify-center gap-2 bg-[#B89B72] px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A6885E]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Cart
                </button>
              </div>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 border border-[#222222] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#222222] transition-colors hover:bg-[#F8F5F0]"
              >
                <MessageCircle className="h-4 w-4 text-[#B89B72]" />
                Order via WhatsApp
              </a>
            </div>

            <div className="mt-5 flex items-center gap-2.5 bg-[#F8F5F0] px-4 py-3 text-xs text-[#6E6A64]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#B89B72]" />
              <span>{resolvedProduct.leadTime} · {resolvedProduct.origin}</span>
            </div>

            <Accordion type="multiple" defaultValue={["dimensions"]} className="mt-7 border-t border-[#EFEAE1]">
              <AccordionItem value="dimensions">
                <AccordionTrigger className="min-h-[48px] font-display text-xl text-[#222222] hover:no-underline">
                  Dimensions &amp; Weight
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-6 text-[#6E6A64] space-y-1.5">
                  <p><strong className="text-[#222222]">Dimensions:</strong> {resolvedProduct.dimensions}</p>
                  <p><strong className="text-[#222222]">Approx. Weight:</strong> {resolvedProduct.weight}</p>
                  <p><strong className="text-[#222222]">Stone &amp; Finish:</strong> {resolvedProduct.stoneColor} ({activeVariant.finish})</p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="care">
                <AccordionTrigger className="min-h-[48px] font-display text-xl text-[#222222] hover:no-underline">
                  Stone Care Instructions
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-6 text-[#6E6A64]">
                  <ul className="list-disc pl-5 space-y-1.5">
                    {resolvedProduct.careNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="guarantee">
                <AccordionTrigger className="min-h-[48px] font-display text-xl text-[#222222] hover:no-underline">
                  100% Breakage-Free Packaging Guarantee
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-6 text-[#6E6A64]">
                  Every piece is individually wrapped, suspended inside high-density carved foam, and shipped inside reinforced wooden crates Pan-India. In the rare event of transit damage, share an unboxing video within 48 hours for a priority free replacement.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </section>

      {/* Bottom: You May Also Like (2 cols mobile, 3 tablet, 4 desktop) */}
      <section className="border-t border-[#EFEAE1] bg-[#F8F5F0] py-12 sm:py-16 md:py-20">
        <div className="site-container">
          <div className="flex items-end justify-between gap-4 border-b border-[#E8E1D7] pb-4 sm:pb-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89B72]">
                Curated Pairings
              </p>
              <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.5rem)] text-[#222222]">
                You May Also Like
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.16em] text-[#222222] hover:text-[#B89B72]"
            >
              View All →
            </Link>
          </div>
          <div className="mt-6 sm:mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {youMayAlsoLike.map((item) => (
              <LightBoutiqueProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
