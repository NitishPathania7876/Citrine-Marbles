import { Link } from "react-router-dom";
import { ArrowUpRight, Eye, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TiltMarbleCard } from "@/components/store/CinematicMotion";
import { buildWhatsAppHref } from "@/lib/stone-catalog";
import type { ProductSummary } from "@/lib/storefront";
import { useCurrency } from "./CurrencyProvider";

export function ProductCard({
  product,
  onInspect
}: {
  product: ProductSummary;
  onInspect?: (product: ProductSummary) => void;
}) {
  const { format, settings } = useCurrency();
  const soldOut = product.stockMode !== "made_to_order" && product.availableQuantity <= 0;
  const whatsappHref = buildWhatsAppHref(
    settings,
    `Hello Citrine Marbles, I would like pricing & details for ${product.name} (${product.categoryName}).`
  );

  return (
    <TiltMarbleCard
      cursorLabel="View"
      className="product-card luxury-product-card group relative flex h-full flex-col border border-[#C8A45D]/20 bg-white"
    >
      <div className="product-image-frame relative">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          {product.coverImage ? (
            <img
              src={product.coverImage}
              alt={product.coverAlt || product.name}
              style={{ objectPosition: `${product.focalX}% ${product.focalY}%` }}
              width={720}
              height={900}
            />
          ) : (
            <img
              src="/assets/slots/home.hero.jpg"
              alt=""
              className="product-placeholder-image"
              aria-hidden="true"
              width={720}
              height={900}
            />
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.isSample && <Badge className="sample-badge">Sample details</Badge>}
          {product.stockMode === "made_to_order" && <Badge className="stone-badge">Made to order</Badge>}
          {soldOut && <Badge variant="secondary">Coming soon</Badge>}
        </div>

        {onInspect && (
          <button
            type="button"
            onClick={() => onInspect(product)}
            aria-label={`Inspect stone specifications for ${product.name}`}
            className="absolute right-3 top-3 z-[3] inline-flex h-9 w-9 items-center justify-center border border-white/40 bg-[#121212]/75 text-white backdrop-blur-sm transition-colors hover:border-[#C8A45D] hover:text-[#C8A45D]"
          >
            <Eye className="h-4 w-4" />
          </button>
        )}

        <div className="luxury-card-quickbar">
          {onInspect ? (
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#C8A45D] px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#121212] transition-colors hover:bg-[#d5b26c]"
            >
              Request Price / View Details
            </button>
          ) : (
            <Link
              to={`/product/${product.slug}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#C8A45D] px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#121212] transition-colors hover:bg-[#d5b26c]"
            >
              Request Price / View Details
            </Link>
          )}
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label={`Inquire on WhatsApp about ${product.name}`}
              className="inline-flex items-center justify-center border border-white/25 bg-[#121212]/90 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#C8A45D] transition-colors hover:border-[#C8A45D]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      <Link to={`/product/${product.slug}`} className="flex flex-1 items-start justify-between gap-4 p-4">
        <div>
          <p className="eyebrow">{product.categoryName}</p>
          <h3 className="mt-1 font-display text-2xl leading-tight text-[#121212]">{product.name}</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{product.summary}</p>
          <p className="mt-3 text-sm font-semibold text-[#121212]">{format(product.priceCents)}</p>
        </div>
        <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-[#C8A45D] transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
      </Link>
    </TiltMarbleCard>
  );
}
