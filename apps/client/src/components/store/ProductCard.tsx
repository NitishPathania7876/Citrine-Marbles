import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatInr, mapBackendProductToBoutique, type BoutiqueProduct } from "@/lib/boutique-catalog";
import type { ProductSummary } from "@/lib/storefront";

export function LightBoutiqueProductCard({ product }: { product: BoutiqueProduct }) {
  const hasSecondary = Boolean(product.secondaryImage && product.secondaryImage !== product.primaryImage);
  const hasDiscount = product.regularPriceInr > product.salePriceInr;

  return (
    <article className="light-product-card group flex h-full flex-col">
      <Link
        to={`/product/${product.slug}`}
        className="light-product-media block"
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

        <div className="pointer-events-none absolute left-3 top-3 z-[2] flex flex-wrap gap-1.5">
          {(product.isOnSale || hasDiscount) && (
            <span className="light-sale-pill">{product.badgeText || "Sale"}</span>
          )}
          <span className="bg-white/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-[#222222] backdrop-blur-sm">
            {product.finish}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B89B72]">
            {product.categoryLabel}
          </p>
          <Link to={`/product/${product.slug}`} className="mt-1.5 block">
            <h3 className="font-display text-[1.4rem] leading-snug text-[#222222] transition-colors group-hover:text-[#B89B72]">
              {product.name}
            </h3>
          </Link>
          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[#6E6A64]">
            {product.subtitle}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-[#F0EAE0]">
          <div className="flex items-baseline gap-2.5">
            <span className="text-sm font-semibold text-[#222222]">
              {formatInr(product.salePriceInr)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-[#6E6A64] line-through">
                {formatInr(product.regularPriceInr)}
              </span>
            )}
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 border border-[#B89B72]/50 bg-[#F8F5F0] px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#222222] transition-colors duration-200 hover:border-[#B89B72] hover:bg-[#B89B72] hover:text-white"
          >
            Choose Options / View Details
            <ArrowRight className="h-3.5 w-3.5" />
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
