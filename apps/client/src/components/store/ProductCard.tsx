import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatInr, mapBackendProductToBoutique, type BoutiqueProduct } from "@/lib/boutique-catalog";
import type { ProductSummary } from "@/lib/storefront";

export function LightBoutiqueProductCard({ product }: { product: BoutiqueProduct }) {
  const hasSecondary = Boolean(product.secondaryImage && product.secondaryImage !== product.primaryImage);
  const hasDiscount = product.regularPriceInr > product.salePriceInr;

  return (
    <article className="light-product-card group flex h-full min-w-0 flex-col">
      <Link
        to={`/product/${product.slug}`}
        className="light-product-media block w-full"
        aria-label={`View ${product.name}`}
      >
        <img
          src={product.primaryImage}
          alt={product.name}
          className="light-product-img light-product-img-primary"
          loading="lazy"
          width={720}
          height={900}
        />
        {hasSecondary && (
          <img
            src={product.secondaryImage}
            alt=""
            aria-hidden="true"
            className="light-product-img light-product-img-secondary"
            loading="lazy"
            width={720}
            height={900}
          />
        )}

        <div className="pointer-events-none absolute left-2 top-2 sm:left-3 sm:top-3 z-[2] flex flex-wrap gap-1 sm:gap-1.5 max-w-[calc(100%-1rem)]">
          {(product.isOnSale || hasDiscount) && (
            <span className="light-sale-pill">{product.badgeText || "Sale"}</span>
          )}
          <span className="bg-white/90 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.1em] text-[#222222] backdrop-blur-sm">
            {product.finish}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-3 sm:p-5">
        <div className="min-w-0">
          <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[#B89B72] line-clamp-1">
            {product.categoryLabel}
          </p>
          <Link to={`/product/${product.slug}`} className="mt-1 sm:mt-1.5 block">
            <h3 className="font-display text-[1.08rem] sm:text-[1.35rem] leading-snug text-[#222222] transition-colors group-hover:text-[#B89B72]">
              {product.name}
            </h3>
          </Link>
          <p className="mt-1 sm:mt-1.5 line-clamp-2 text-[11px] sm:text-xs leading-4 sm:leading-5 text-[#6E6A64]">
            {product.subtitle}
          </p>
        </div>

        <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-[#F0EAE0]">
          <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2.5">
            <span className="text-xs sm:text-sm font-semibold text-[#222222]">
              {formatInr(product.salePriceInr)}
            </span>
            {hasDiscount && (
              <span className="text-[11px] sm:text-xs text-[#6E6A64] line-through">
                {formatInr(product.regularPriceInr)}
              </span>
            )}
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="mt-2.5 sm:mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 border border-[#B89B72]/50 bg-[#F8F5F0] px-2.5 sm:px-3 py-2 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.1em] sm:tracking-[0.14em] text-[#222222] text-center transition-colors duration-200 hover:border-[#B89B72] hover:bg-[#B89B72] hover:text-white"
          >
            <span className="sm:hidden">Choose Options</span>
            <span className="hidden sm:inline">Choose Options / View Details</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Backwards-compatible wrapper when rendering a raw backend ProductSummary */
export function ProductCard({
  product
}: {
  product: ProductSummary;
  onInspect?: (product: ProductSummary) => void;
}) {
  const mapped = mapBackendProductToBoutique(product);
  return <LightBoutiqueProductCard product={mapped} />;
}
