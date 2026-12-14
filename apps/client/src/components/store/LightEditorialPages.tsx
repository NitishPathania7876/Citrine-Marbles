import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  Mail,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import {
  BOUTIQUE_PRODUCTS,
  SHOWCASE_IMAGES,
  buildConciergeWhatsappLink,
  matchGiftBudget,
  type GiftBudgetTier
} from "@/lib/boutique-catalog";
import { CRAFT_PILLARS } from "@/lib/stone-catalog";
import { sendInquiry } from "@/lib/storefront";
import { useCurrency } from "./CurrencyProvider";
import { LightBoutiqueProductCard } from "./ProductCard";

const BUDGET_PILLS: Array<{ id: GiftBudgetTier | "all"; label: string }> = [
  { id: "all", label: "All Gift Pieces" },
  { id: "under-1500", label: "Under ₹1,500" },
  { id: "under-3000", label: "Under ₹3,000" },
  { id: "under-5000", label: "Under ₹5,000" },
  { id: "luxury-hampers", label: "Luxury Hampers (Under ₹8,000)" }
];

export function LightGiftsShopView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialBudget = (searchParams.get("budget") as GiftBudgetTier | null) || "all";
  const [budget, setBudget] = useState<GiftBudgetTier | "all">(
    BUDGET_PILLS.some((pill) => pill.id === initialBudget) ? initialBudget : "all"
  );

  const [quoteName, setQuoteName] = useState("");
  const [quoteEmail, setQuoteEmail] = useState("");
  const [quotePhone, setQuotePhone] = useState("");
  const [quoteOccasion, setQuoteOccasion] = useState("Wedding & Trousseau Return Gifts");
  const [quoteQuantity, setQuoteQuantity] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const paramBudget = (searchParams.get("budget") as GiftBudgetTier | null) || "all";
    setBudget(BUDGET_PILLS.some((pill) => pill.id === paramBudget) ? paramBudget : "all");
  }, [searchParams]);

  const giftProducts = useMemo(() => {
    const eligible = BOUTIQUE_PRODUCTS.filter((item) => item.isGiftEligible);
    return eligible.filter((item) => matchGiftBudget(item, budget));
  }, [budget]);

  const selectBudget = (next: GiftBudgetTier | "all") => {
    setBudget(next);
    const params = new URLSearchParams(searchParams);
    if (next === "all") {
      params.delete("budget");
    } else {
      params.set("budget", next);
    }
    setSearchParams(params);
  };

  const handleBulkSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await sendInquiry({
        name: quoteName.trim(),
        email: quoteEmail.trim(),
        phone: quotePhone.trim(),
        subject: `Bulk Gift Quote: ${quoteOccasion}`,
        message: `Occasion: ${quoteOccasion}\nEstimated Box Quantity: ${quoteQuantity || "Not specified"}\nBudget Filter: ${budget}\nCustom Monogram / Notes: ${quoteNotes || "Please share bulk catalog & pricing tiers."}`
      });
      toast.success("Bulk gifting quote request received! Our Udaipur gifting concierge will reply shortly.");
      setQuoteName("");
      setQuoteEmail("");
      setQuotePhone("");
      setQuoteQuantity("");
      setQuoteNotes("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send quote request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFFFFF] text-[#222222] w-full max-w-full">
      {/* Bright Editorial Gifting Banner */}
      <section className="bg-[#F8F5F0] border-b border-[#EFEAE1] py-12 sm:py-16 md:py-20">
        <div className="site-container grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B72]">
              The Gifts Shop
            </p>
            <h1 className="mt-2.5 font-display text-[clamp(1.85rem,4.5vw,3.75rem)] leading-[1.08] text-[#222222]">
              Thoughtful Luxury — Handcrafted Marble Gifts for Weddings &amp; Celebrations
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#6E6A64] sm:text-base">
              Move beyond perishable hampers. Present hand-carved Makrana marble keepsakes with
              foil-stamped couple monograms, champagne velvet gift trunks, and insured Pan-India delivery.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row flex-wrap gap-3">
              <a
                href="#bulk-quote"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#B89B72] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A6885E]"
              >
                Request Bulk Quote
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href="#gift-catalogue"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 border border-[#D9D0C3] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#222222] hover:border-[#B89B72]"
              >
                Shop by Budget
              </a>
            </div>
          </div>

          <div className="overflow-hidden border border-[#E8E1D7] bg-white aspect-[4/3]">
            <img
              src={SHOWCASE_IMAGES.gift}
              alt="Citrine Marbles rigid champagne velvet gift hamper with handcrafted bowl and lotus diyas"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Monogram Engraving & Velvet Gift Packaging Highlight Cards */}
      <section className="site-container py-10 sm:py-12 md:py-16">
        <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-3">
          <article className="border border-[#EFEAE1] bg-[#FAF8F4] p-6 sm:p-7">
            <Sparkles className="h-6 w-6 text-[#B89B72]" />
            <h2 className="mt-4 font-display text-2xl text-[#222222]">
              Custom Monogram Engraving
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6E6A64]">
              Add couple initials, wedding crests, or corporate logos in brushed brass inlay or laser-etched champagne gold (from MOQ 10 boxes).
            </p>
          </article>
          <article className="border border-[#EFEAE1] bg-[#FAF8F4] p-6 sm:p-7">
            <Gift className="h-6 w-6 text-[#B89B72]" />
            <h2 className="mt-4 font-display text-2xl text-[#222222]">
              Velvet &amp; Rigid Gift Packaging
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6E6A64]">
              Each hamper arrives inside linen-textured rigid ivory trunks lined with champagne velvet and personalized wax-sealed note cards.
            </p>
          </article>
          <article className="border border-[#EFEAE1] bg-[#FAF8F4] p-6 sm:p-7">
            <PackageCheck className="h-6 w-6 text-[#B89B72]" />
            <h2 className="mt-4 font-display text-2xl text-[#222222]">
              Destination Wedding Logistics
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6E6A64]">
              Direct coordinated hotel delivery across Udaipur, Jaipur, Goa, Delhi &amp; Mumbai with our 100% breakage-free guarantee.
            </p>
          </article>
        </div>
      </section>

      {/* Budget Filter Pills (Smooth Mobile Touch Scroll + Clean Wrap) & Gift Grid */}
      <section id="gift-catalogue" className="site-container pb-12 sm:pb-16 md:pb-20 scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 border-b border-[#EFEAE1] pb-5 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89B72]">
              Curated Gift Tiers
            </p>
            <h2 className="mt-1.5 font-display text-[clamp(1.6rem,3.2vw,2.5rem)] text-[#222222]">
              Shop Gifts by Budget
            </h2>
          </div>

          <div
            className="-mx-4 px-4 overflow-x-auto no-scrollbar sm:mx-0 sm:px-0 sm:overflow-visible flex flex-nowrap sm:flex-wrap gap-2 pb-1"
            role="tablist"
            aria-label="Filter gifts by budget"
          >
            {BUDGET_PILLS.map((pill) => {
              const active = budget === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectBudget(pill.id)}
                  className={`shrink-0 min-h-[44px] whitespace-nowrap border px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                    active
                      ? "border-[#B89B72] bg-[#B89B72] text-white"
                      : "border-[#E2DAD0] bg-white text-[#222222] hover:border-[#B89B72]"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 sm:mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {giftProducts.map((product) => (
            <LightBoutiqueProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Request Bulk Wedding / Corporate Quote Form */}
      <section id="bulk-quote" className="border-t border-[#EFEAE1] bg-[#F8F5F0] py-12 sm:py-16 md:py-20 scroll-mt-24">
        <div className="site-container grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89B72]">
              Wedding &amp; Corporate Desk
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.7rem,3.4vw,2.65rem)] text-[#222222]">
              Request a Bulk Wedding or Corporate Quote
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#6E6A64]">
              Tell us your event dates, approximate box count, and preferred budget tier. We prepare volume pricing and sample box previews within 24 hours.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-[#222222]">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B89B72]" />
                Tiered volume pricing from 20 to 1,000+ gift boxes
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B89B72]" />
                Custom gold foil monogram sleeves &amp; wax-sealed cards
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B89B72]" />
                Direct venue delivery &amp; damage-free replacement cover
              </li>
            </ul>
          </div>

          <form
            onSubmit={handleBulkSubmit}
            className="border border-[#E8E1D7] bg-white p-5 sm:p-8 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="gift-name" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                  Your Name *
                </label>
                <input
                  id="gift-name"
                  required
                  value={quoteName}
                  onChange={(e) => setQuoteName(e.target.value)}
                  placeholder="Riya Kapoor"
                  className="mt-1.5 min-h-[44px] w-full border border-[#E2DAD0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>
              <div>
                <label htmlFor="gift-email" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                  Email Address *
                </label>
                <input
                  id="gift-email"
                  type="email"
                  required
                  value={quoteEmail}
                  onChange={(e) => setQuoteEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="mt-1.5 min-h-[44px] w-full border border-[#E2DAD0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>
              <div>
                <label htmlFor="gift-phone" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                  Phone / WhatsApp
                </label>
                <input
                  id="gift-phone"
                  value={quotePhone}
                  onChange={(e) => setQuotePhone(e.target.value)}
                  placeholder="+91 98..."
                  className="mt-1.5 min-h-[44px] w-full border border-[#E2DAD0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>
              <div>
                <label htmlFor="gift-qty" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                  Quantity &amp; Event Month
                </label>
                <input
                  id="gift-qty"
                  value={quoteQuantity}
                  onChange={(e) => setQuoteQuantity(e.target.value)}
                  placeholder="e.g. 75 boxes · December"
                  className="mt-1.5 min-h-[44px] w-full border border-[#E2DAD0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="gift-occasion" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                Occasion Type
              </label>
              <select
                id="gift-occasion"
                value={quoteOccasion}
                onChange={(e) => setQuoteOccasion(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[#E2DAD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
              >
                <option>Wedding &amp; Trousseau Return Gifts</option>
                <option>Corporate Festive &amp; Executive Gifting</option>
                <option>Housewarming &amp; Milestone Celebration</option>
              </select>
            </div>

            <div>
              <label htmlFor="gift-notes" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                Monogram / Customization Notes
              </label>
              <textarea
                id="gift-notes"
                rows={3}
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                placeholder="Share target budget per gift box, custom monogram initials, or preferred products..."
                className="mt-1.5 w-full border border-[#E2DAD0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#B89B72] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A6885E] disabled:opacity-60"
            >
              {submitting ? "Sending Request..." : "Request Bulk Quote"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

export function LightAboutAndCraftView() {
  return (
    <div className="bg-[#FFFFFF] text-[#222222] w-full max-w-full">
      {/* Warm Ivory Hero */}
      <section className="bg-[#F8F5F0] border-b border-[#EFEAE1] py-12 sm:py-16 md:py-20">
        <div className="site-container grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="aspect-[4/5] overflow-hidden border border-[#E8E1D7] bg-white">
            <img
              src={SHOWCASE_IMAGES.atelier}
              alt="Rajasthani master stone carver polishing Makrana white marble by hand"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B72]">
              Udaipur, Rajasthan · Est. Heritage
            </p>
            <h1 className="mt-2.5 font-display text-[clamp(1.85rem,4.5vw,3.75rem)] leading-[1.08] text-[#222222]">
              From Raw Quarry Blocks to Quiet Everyday Heirlooms
            </h1>
            <p className="mt-4 text-sm leading-7 text-[#6E6A64] sm:text-base">
              Born in Udaipur — India’s enduring city of stone — Citrine Marbles brings over 15 years
              of artisanal marble shaping and architectural sourcing directly into modern residences,
              powder rooms, and celebratory moments.
            </p>
            <p className="mt-4 text-sm leading-7 text-[#6E6A64] sm:text-base">
              We never cast crushed marble dust or synthetic resin. Every wash basin, fluted bowl,
              and sacred urli is cut from solid natural stone blocks so the mineral veining belongs
              uniquely to your home.
            </p>
            <div className="mt-7 grid grid-cols-3 gap-3 sm:gap-4 border-t border-[#E8E1D7] pt-6">
              <div>
                <p className="font-display text-2xl sm:text-3xl text-[#222222]">15+</p>
                <p className="text-[11px] sm:text-xs text-[#6E6A64]">Years Stone Heritage</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl text-[#222222]">100%</p>
                <p className="text-[11px] sm:text-xs text-[#6E6A64]">Solid Carved Stone</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl text-[#222222]">4.8★</p>
                <p className="text-[11px] sm:text-xs text-[#6E6A64]">Safe Delivery Score</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Stage Process Grid */}
      <section className="site-container py-12 sm:py-16 md:py-24">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
            The Journey of Each Piece
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.7rem,3.4vw,3rem)] text-[#222222]">
            How Citrine Marbles Crafts Every Object
          </h2>
        </div>

        <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CRAFT_PILLARS.map((pillar) => (
            <article
              key={pillar.step}
              className="border border-[#EFEAE1] bg-[#FAF8F4] p-5 sm:p-6 transition-colors hover:border-[#B89B72]"
            >
              <span className="font-display text-3xl text-[#B89B72]">{pillar.step}</span>
              <h3 className="mt-3 font-display text-2xl text-[#222222]">{pillar.title}</h3>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                {pillar.subtitle}
              </p>
              <p className="mt-3 text-sm leading-6 text-[#6E6A64]">{pillar.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Quality & Breakage-Free Standards Strip */}
      <section className="bg-[#F8F5F0] border-t border-[#EFEAE1] py-12 sm:py-16 md:py-20">
        <div className="site-container flex flex-col items-start justify-between gap-6 sm:gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <Award className="h-7 w-7 text-[#B89B72]" />
            <h2 className="mt-3 font-display text-[clamp(1.65rem,3.2vw,2.6rem)] text-[#222222]">
              Engineered for Zero-Damage Transit Across India
            </h2>
            <p className="mt-3 text-sm leading-7 text-[#6E6A64]">
              Each sculpted piece undergoes caliper checks, 7-stage water-honing, food-safe hydrophobic sealing, and custom dual-foam wooden crating before dispatch.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 bg-[#B89B72] px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A6885E]"
          >
            Explore the Collection
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

const CONTACT_INQUIRY_TYPES = [
  "Home Decor Order",
  "Architectural Marble",
  "Wedding/Corporate Bulk Gifting"
] as const;

export function LightContactView() {
  const { settings } = useCurrency();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [inquiryType, setInquiryType] =
    useState<(typeof CONTACT_INQUIRY_TYPES)[number]>("Home Decor Order");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const showroomAddress = settings.address?.trim() || "Udaipur, Rajasthan, India";
  const contactPhone = settings.contact_phone?.trim() || "";
  const contactEmail = settings.contact_email?.trim() || "contact@citrinemarbles.com";
  const whatsappUrl = buildConciergeWhatsappLink(
    settings,
    "Hello Citrine Marbles Concierge, I have a question regarding an order / architectural marble selection."
  );
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `Citrine Marbles ${showroomAddress}`
  )}`;
  const mapEmbedUrl = settings.map_embed_url?.startsWith("https://")
    ? settings.map_embed_url
    : `https://www.google.com/maps?q=${encodeURIComponent(showroomAddress)}&output=embed`;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await sendInquiry({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: inquiryType,
        message: `Inquiry Type: ${inquiryType}\n\n${message.trim()}`
      });
      toast.success("Thank you! Your inquiry has been received by our Udaipur team.");
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send message");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFFFFF] text-[#222222] w-full max-w-full">
      {/* Bright Ivory Contact Header */}
      <section className="border-b border-[#EFEAE1] bg-[#F8F5F0] py-10 sm:py-12 md:py-16">
        <div className="site-container max-w-3xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
            Showroom &amp; Concierge
          </p>
          <h1 className="mt-2 font-display text-[clamp(1.85rem,4.5vw,3.75rem)] leading-tight text-[#222222]">
            Visit Our Showroom or Speak With Us
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 sm:leading-7 text-[#6E6A64] sm:text-base">
            Connect directly with our Udaipur marble specialists for home decor orders, custom
            architectural slabs, or bulk wedding &amp; corporate gifting.
          </p>
        </div>
      </section>

      {/* Clean Bright Single-Column Mobile -> Two-Column Desktop Contact Layout */}
      <section className="site-container py-10 sm:py-12 md:py-16">
        <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          {/* Left Column: Address, Phone/WhatsApp, Email, Hours */}
          <div className="space-y-5">
            <article className="border border-[#EFEAE1] bg-[#FAF8F4] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B89B72]">
                    Showroom Address
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl text-[#222222]">
                    Citrine Marbles Udaipur
                  </h2>
                </div>
                <MapPin className="h-5 w-5 shrink-0 text-[#B89B72]" />
              </div>
              <p className="mt-3 text-sm leading-6 text-[#6E6A64]">{showroomAddress}</p>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#B89B72] hover:text-[#222222]"
              >
                Open Directions in Maps
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </article>

            <article className="border border-[#EFEAE1] bg-[#FAF8F4] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B89B72]">
                    Direct Phone &amp; Email
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl text-[#222222]">
                    Concierge Desk
                  </h2>
                </div>
                <Phone className="h-5 w-5 shrink-0 text-[#B89B72]" />
              </div>
              <div className="mt-3 space-y-1 text-sm text-[#6E6A64]">
                {contactPhone && (
                  <p>
                    <a href={`tel:${contactPhone}`} className="inline-flex min-h-[44px] items-center font-medium text-[#222222] hover:text-[#B89B72]">
                      Phone: {contactPhone}
                    </a>
                  </p>
                )}
                <p>
                  <a href={`mailto:${contactEmail}`} className="inline-flex min-h-[44px] items-center gap-2 font-medium text-[#222222] hover:text-[#B89B72] break-all">
                    <Mail className="h-4 w-4 shrink-0 text-[#B89B72]" />
                    <span>{contactEmail}</span>
                  </a>
                </p>
              </div>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#B89B72] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#A6885E]"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp Concierge
              </a>
            </article>

            <article className="border border-[#EFEAE1] bg-[#FAF8F4] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B89B72]">
                    Showroom Hours
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl text-[#222222]">
                    Monday – Saturday
                  </h2>
                </div>
                <Clock className="h-5 w-5 shrink-0 text-[#B89B72]" />
              </div>
              <p className="mt-2 text-sm text-[#6E6A64]">
                10:00 AM – 7:30 PM IST · Sundays by Private Appointment
              </p>
            </article>
          </div>

          {/* Right Column: Clean Light Inquiry Form + Embedded Google Map */}
          <div className="space-y-6 sm:space-y-8 min-w-0">
            <form
              onSubmit={handleSubmit}
              className="border border-[#EFEAE1] bg-[#FFFFFF] p-5 sm:p-8 shadow-sm space-y-5"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89B72]">
                  Send an Inquiry
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl text-[#222222]">
                  How Can We Assist You?
                </h2>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64] mb-2">
                  Inquiry Type
                </p>
                <div className="flex flex-wrap gap-2">
                  {CONTACT_INQUIRY_TYPES.map((type) => {
                    const active = inquiryType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setInquiryType(type)}
                        className={`min-h-[44px] border px-3.5 py-2 text-xs font-medium transition-colors ${
                          active
                            ? "border-[#B89B72] bg-[#B89B72] text-white"
                            : "border-[#E2DAD0] bg-[#FAF8F4] text-[#222222] hover:border-[#B89B72]"
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                    Full Name *
                  </label>
                  <input
                    id="c-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Sharma"
                    className="mt-1.5 min-h-[44px] w-full border border-[#E2DAD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
                  />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                    Email Address *
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="mt-1.5 min-h-[44px] w-full border border-[#E2DAD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-phone" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                  Phone Number
                </label>
                <input
                  id="c-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="mt-1.5 min-h-[44px] w-full border border-[#E2DAD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>

              <div>
                <label htmlFor="c-msg" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6A64]">
                  Message / Project Requirements *
                </label>
                <textarea
                  id="c-msg"
                  required
                  minLength={10}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share product names, dimensions, wedding quantities, or delivery city..."
                  className="mt-1.5 w-full border border-[#E2DAD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B89B72]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#B89B72] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A6885E] disabled:opacity-60"
              >
                {submitting ? "Sending Inquiry..." : "Submit Inquiry"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Clean Light-Styled Embedded Google Map */}
            <div className="overflow-hidden border border-[#EFEAE1] bg-[#FAF8F4]">
              <iframe
                title="Citrine Marbles Showroom Map"
                src={mapEmbedUrl}
                loading="lazy"
                className="h-64 sm:h-72 w-full border-0 grayscale-[25%] contrast-[96%]"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
