import { useEffect, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Layers,
  MapPin,
  MessageCircle,
  Ruler,
  Sparkles,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/components/store/CurrencyProvider";
import {
  buildWhatsAppHref,
  type StoneFinish,
  type StoneShowcaseItem
} from "@/lib/stone-catalog";

const finishFeelDescriptions: Record<StoneFinish, string> = {
  "Mirror Polish": "Mirror-gloss crystalline reflection that amplifies natural veining depth.",
  Honed: "Velvety matte architectural sheen with understated, glare-free elegance.",
  "Brass Inlay": "Hand-chiseled Parchin Kari channels inlaid with brushed brass or mother-of-pearl.",
  Leather: "Tactile micro-textured surface offering organic grip and rich mineral warmth."
};

export function StoneTexturePreview({
  item,
  finish
}: {
  item: StoneShowcaseItem;
  finish: StoneFinish;
}) {
  if (item.image) {
    return (
      <img
        src={item.image}
        alt={item.name}
        className="h-full w-full object-cover transition-transform duration-500 ease-out"
        style={{
          objectPosition: `${item.focalX ?? 50}% ${item.focalY ?? 50}%`,
          filter:
            finish === "Mirror Polish"
              ? "contrast(1.07) brightness(1.02)"
              : finish === "Leather"
                ? "contrast(1.08) saturate(0.95)"
                : "contrast(0.98)"
        }}
      />
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: item.swatchGradient }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 600 480"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M-20 85 C 120 40, 210 190, 360 130 C 480 82, 540 160, 620 120"
          fill="none"
          stroke={item.veinColor}
          strokeWidth="2.4"
        />
        <path
          d="M-10 210 C 140 270, 260 155, 410 240 C 510 296, 560 220, 620 260"
          fill="none"
          stroke={item.veinAccent}
          strokeWidth="1.6"
        />
        <path
          d="M40 460 C 160 320, 310 380, 440 280 C 515 220, 565 130, 610 40"
          fill="none"
          stroke={item.veinColor}
          strokeWidth="1.8"
        />
        <path
          d="M-30 340 C 90 300, 190 365, 330 330 C 445 300, 520 390, 620 355"
          fill="none"
          stroke={item.veinAccent}
          strokeWidth="1.1"
        />
      </svg>
      {finish === "Mirror Polish" && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(125deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 36%, transparent 58%)"
          }}
        />
      )}
      {finish === "Leather" && (
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "radial-gradient(rgba(18,18,18,0.14) 1px, transparent 0)",
            backgroundSize: "4px 4px"
          }}
        />
      )}
    </div>
  );
}

export function StoneSpecModal({
  item,
  open,
  onOpenChange
}: {
  item: StoneShowcaseItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { format, settings } = useCurrency();
  const [selectedFinish, setSelectedFinish] = useState<StoneFinish>("Mirror Polish");
  const [zoomed, setZoomed] = useState(false);
  const [pan, setPan] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (item) {
      setSelectedFinish(item.defaultFinish);
      setZoomed(false);
      setPan({ x: 50, y: 50 });
    }
  }, [item]);

  if (!item) return null;

  const inquiryMessage = `Hello Citrine Marbles, I would like pricing and slab availability for ${item.name} (${item.family}, ${selectedFinish} finish).`;
  const whatsappHref = buildWhatsAppHref(settings, inquiryMessage);

  const handlePanMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100));
    setPan({ x, y });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] max-w-4xl overflow-y-auto border-[#C8A45D]/40 bg-[#F8F6F2] p-0 text-[#121212] sm:rounded-none">
        <div className="grid md:grid-cols-[1.05fr_1fr]">
          <div
            onClick={() => setZoomed((current) => !current)}
            onMouseMove={handlePanMove}
            className={`relative min-h-[280px] overflow-hidden bg-[#121212] md:min-h-[500px] ${
              zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
            }`}
          >
            <div
              className="h-full w-full transition-transform duration-300 ease-out"
              style={{
                transformOrigin: `${pan.x}% ${pan.y}%`,
                transform: zoomed ? "scale(2.1)" : "scale(1)"
              }}
            >
              <StoneTexturePreview item={item} finish={selectedFinish} />
            </div>

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setZoomed((current) => !current);
              }}
              aria-label={zoomed ? "Reset texture zoom" : "Zoom in on stone texture"}
              className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 border border-[#C8A45D]/60 bg-[#121212]/85 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C8A45D] backdrop-blur-sm transition-colors hover:bg-[#121212]"
            >
              {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
              {zoomed ? "Reset Zoom" : "Zoom Texture"}
            </button>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#121212]/90 via-[#121212]/40 to-transparent p-5 text-white">
              <span className="inline-flex items-center gap-1.5 border border-[#C8A45D]/60 bg-[#121212]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D]">
                <Sparkles className="h-3 w-3" /> {item.family}
              </span>
              <p className="mt-2 text-xs text-white/80">
                Previewing <strong className="font-medium text-white">{selectedFinish}</strong> finish ·{" "}
                {zoomed ? "Move cursor to inspect veins" : "Click slab to inspect 2.1× macro grain"}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 md:p-8">
            <div>
              <DialogHeader className="text-left">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C8A45D]">
                  Architectural Stone Specification
                </p>
                <DialogTitle className="mt-2 font-display text-3xl font-normal leading-tight text-[#121212] md:text-4xl">
                  {item.name}
                </DialogTitle>
                <DialogDescription className="mt-2 text-sm leading-6 text-[#5E584F]">
                  {item.description}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B645B]">
                  Select Surface Finish
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {item.finishes.map((finish) => {
                    const active = selectedFinish === finish;
                    return (
                      <button
                        key={finish}
                        type="button"
                        onClick={() => setSelectedFinish(finish)}
                        className={`inline-flex items-center gap-1.5 border px-3.5 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                          active
                            ? "border-[#121212] bg-[#121212] text-[#F8F6F2]"
                            : "border-[#C8A45D]/40 bg-white text-[#121212] hover:border-[#C8A45D]"
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5 text-[#C8A45D]" />}
                        {finish}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-[#6B645B]">{finishFeelDescriptions[selectedFinish]}</p>
              </div>

              <dl className="mt-6 grid grid-cols-1 gap-3 border-y border-[#C8A45D]/25 py-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A7267]">
                    <Ruler className="h-3.5 w-3.5 text-[#C8A45D]" /> Thickness / Dimensions
                  </dt>
                  <dd className="mt-1 font-medium text-[#121212]">{item.thickness}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A7267]">
                    <MapPin className="h-3.5 w-3.5 text-[#C8A45D]" /> Quarry Origin
                  </dt>
                  <dd className="mt-1 font-medium text-[#121212]">{item.origin}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A7267]">
                    <Layers className="h-3.5 w-3.5 text-[#C8A45D]" /> Recommended Applications
                  </dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {item.applications.map((app) => (
                      <span
                        key={app}
                        className="border border-[#C8A45D]/30 bg-white px-2.5 py-1 text-xs text-[#2E2923]"
                      >
                        {app}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6">
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A7267]">
                    {item.isLiveProduct ? "Studio Price" : "Indicative Studio Rate"}
                  </p>
                  <p className="font-display text-2xl text-[#121212]">
                    {format(item.priceHintCents)}{" "}
                    <span className="font-sans text-xs font-normal text-[#7A7267]">{item.priceUnit}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 border border-[#C8A45D] bg-[#C8A45D] px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#121212] transition-colors hover:bg-[#b58f48]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Inquire on WhatsApp
                  </a>
                ) : (
                  <Button
                    asChild
                    className="flex-1 rounded-none border border-[#C8A45D] bg-[#C8A45D] py-6 text-xs font-semibold uppercase tracking-[0.15em] text-[#121212] hover:bg-[#b58f48]"
                    onClick={() => onOpenChange(false)}
                  >
                    <Link to={`/contact?subject=${encodeURIComponent(`WhatsApp / Price Inquiry: ${item.name} (${selectedFinish})`)}`}>
                      <MessageCircle className="mr-2 h-4 w-4" />
                      Inquire on WhatsApp / Studio
                    </Link>
                  </Button>
                )}

                {item.slug ? (
                  <Button
                    asChild
                    variant="outline"
                    className="rounded-none border-[#121212] bg-transparent py-6 text-xs font-semibold uppercase tracking-[0.15em] text-[#121212] hover:bg-[#121212] hover:text-white"
                    onClick={() => onOpenChange(false)}
                  >
                    <Link to={`/product/${item.slug}`}>
                      Full Piece <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                ) : (
                  <Button
                    asChild
                    variant="outline"
                    className="rounded-none border-[#121212] bg-transparent py-6 text-xs font-semibold uppercase tracking-[0.15em] text-[#121212] hover:bg-[#121212] hover:text-white"
                    onClick={() => onOpenChange(false)}
                  >
                    <a href="#lead-capture">
                      Estimate Slab <ArrowRight className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
