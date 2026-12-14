import { useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Gem, ShieldCheck, Sparkles } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/components/store/CurrencyProvider";
import { useAnalytics } from "@/components/store/AnalyticsProvider";
import { LightHomeView } from "@/components/store/LightHomeSections";
import {
  LightCollectionView,
  LightProductDetailView
} from "@/components/store/LightCatalogAndProduct";
import {
  LightAboutAndCraftView,
  LightContactView,
  LightGiftsShopView
} from "@/components/store/LightEditorialPages";
import { BOUTIQUE_PRODUCTS, SHOWCASE_IMAGES, buildConciergeWhatsappLink } from "@/lib/boutique-catalog";
import { getCatalog, getProduct } from "@/lib/storefront";
import { usePageMeta } from "@/lib/page-meta";

function PageIntro({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return (
    <section className="border-b border-[#EFEAE1] bg-[#F8F5F0] py-12 md:py-16">
      <div className="site-container max-w-4xl text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B89B72]">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-display text-4xl text-[#222222] sm:text-5xl md:text-6xl">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-[#6E6A64] sm:text-base">
          {copy}
        </p>
      </div>
    </section>
  );
}

export function HomePage() {
  const catalog = useQuery({
    queryKey: ["catalog", "all-home"],
    queryFn: () => getCatalog()
  });
  const { settings } = useCurrency();

  usePageMeta({
    title: settings.home_seo_title || "Citrine Marbles | Handcrafted Luxury Marble Decor from Udaipur",
    description:
      settings.home_seo_description ||
      "Timeless handcrafted white Makrana marble bowls, wash basins, decorative trays, urlis, and bespoke wedding gifts from Udaipur.",
    image: SHOWCASE_IMAGES.hero
  });

  return <LightHomeView backendProducts={catalog.data?.products ?? []} />;
}

export function ShopPage() {
  const catalog = useQuery({
    queryKey: ["catalog", "shop-all"],
    queryFn: () => getCatalog()
  });
  const { settings } = useCurrency();

  usePageMeta({
    title: settings.shop_seo_title || "Shop All Collections | Citrine Marbles",
    description:
      settings.shop_seo_description ||
      "Browse handcrafted marble wash basins, bowls, decorative trays, bathroom sets, mandir urlis, and architectural slabs.",
    image: SHOWCASE_IMAGES.bowl
  });

  return <LightCollectionView backendProducts={catalog.data?.products ?? []} />;
}

export function BestSellersPage() {
  const catalog = useQuery({
    queryKey: ["catalog", "best-sellers"],
    queryFn: () => getCatalog()
  });

  usePageMeta({
    title: "Best Sellers | Citrine Marbles",
    description: "Explore our most loved handcrafted marble bowls, scalloped wash basins, and lotus urlis.",
    image: SHOWCASE_IMAGES.bowl
  });

  return (
    <LightCollectionView
      backendProducts={catalog.data?.products ?? []}
      forcedBestSellers
    />
  );
}

export function CategoryPage() {
  const { slug = "" } = useParams();
  const catalog = useQuery({
    queryKey: ["catalog", "category-view", slug],
    queryFn: () => getCatalog()
  });

  const isGiftsSlug =
    slug === "wedding-event-gifts" ||
    slug === "marble-gifts-corporate" ||
    slug === "wedding-trousseau-gifts";

  usePageMeta({
    title: isGiftsSlug
      ? "The Gifts Shop | Citrine Marbles Wedding & Corporate Gifting"
      : "Collections | Citrine Marbles",
    description: isGiftsSlug
      ? "Handcrafted marble wedding favors, trousseau trunks, and monogrammed corporate gifts crafted in Udaipur."
      : "Discover handcrafted Makrana marble bowls, wash basins, trays, and architectural stone accents.",
    image: isGiftsSlug ? SHOWCASE_IMAGES.gift : SHOWCASE_IMAGES.bowl
  });

  if (isGiftsSlug) {
    return <LightGiftsShopView />;
  }

  return <LightCollectionView backendProducts={catalog.data?.products ?? []} />;
}

export function GiftsPage() {
  usePageMeta({
    title: "The Gifts Shop | Citrine Marbles – Wedding & Corporate Marble Gifting",
    description:
      "Shop handcrafted marble gifts by budget — Under ₹1,500, Under ₹3,000, Under ₹5,000 & Luxury Hampers with custom monogramming.",
    image: SHOWCASE_IMAGES.gift
  });

  return <LightGiftsShopView />;
}

export function ProductPage() {
  const { slug = "" } = useParams();
  const isCuratedOnly = useMemo(
    () => BOUTIQUE_PRODUCTS.some((item) => item.slug === slug),
    [slug]
  );

  const productQuery = useQuery({
    queryKey: ["product", slug],
    queryFn: () => getProduct(slug),
    enabled: Boolean(slug) && !isCuratedOnly,
    retry: false
  });
  const catalogQuery = useQuery({
    queryKey: ["catalog", "product-related"],
    queryFn: () => getCatalog()
  });
  const { track } = useAnalytics();

  const backendProduct = productQuery.data?.product;
  const curatedProduct = BOUTIQUE_PRODUCTS.find((item) => item.slug === slug);

  useEffect(() => {
    if (!backendProduct) return;
    track("product_view", {
      productId: backendProduct.id,
      variantId: backendProduct.variants[0]?.id,
      sku: backendProduct.variants[0]?.sku
    });
  }, [backendProduct, track]);

  usePageMeta({
    title: `${curatedProduct?.name || backendProduct?.name || "Creation"} | Citrine Marbles`,
    description:
      curatedProduct?.subtitle ||
      backendProduct?.seoDescription ||
      "Handcrafted Udaipur marble creation protected by our 100% breakage-free wooden crate guarantee.",
    image: curatedProduct?.primaryImage || backendProduct?.coverImage || SHOWCASE_IMAGES.bowl
  });

  if (!isCuratedOnly && productQuery.isPending) {
    return (
      <section className="site-container py-20">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[4/5] animate-pulse bg-[#F8F5F0]" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse bg-[#F8F5F0]" />
            <div className="h-24 w-full animate-pulse bg-[#F8F5F0]" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <LightProductDetailView
      backendProduct={backendProduct}
      allBackendProducts={catalogQuery.data?.products ?? []}
    />
  );
}

export function AboutPage() {
  usePageMeta({
    title: "About Us & Craftsmanship | Citrine Marbles",
    description:
      "Learn how Citrine Marbles hand-carves raw Makrana & Carrara stone into enduring architectural home objects in Udaipur.",
    image: SHOWCASE_IMAGES.atelier
  });
  return <LightAboutAndCraftView />;
}

export function CraftsmanshipPage() {
  usePageMeta({
    title: "Craftsmanship & Quarry Heritage | Citrine Marbles",
    description:
      "Inside our Udaipur stone atelier: ethical quarry sourcing, Rajasthani hand-carving, mirror honing, and wooden crate packaging.",
    image: SHOWCASE_IMAGES.atelier
  });
  return <LightAboutAndCraftView />;
}

export function ContactPage() {
  usePageMeta({
    title: "Contact Us & Udaipur Showroom | Citrine Marbles",
    description:
      "Visit our Udaipur showroom or request inquiries for home decor orders, architectural marble slabs, or wedding & corporate bulk gifting.",
    image: SHOWCASE_IMAGES.hero
  });
  return <LightContactView />;
}

export function FaqPage() {
  const { settings } = useCurrency();
  usePageMeta({
    title: "Frequently Asked Questions | Citrine Marbles",
    description: "Answers about natural marble veining, safe wooden crate shipping, and custom gifting."
  });
  const defaultItems = [
    [
      "Will my piece look identical to the studio photograph?",
      "Because every piece is carved from solid natural marble (never resin or ceramic), mineral veining and crystalline warmth vary gently from block to block — making your object genuinely one of a kind."
    ],
    [
      "How does your 100% Breakage-Free Delivery Guarantee work?",
      "Each product ships suspended inside custom-cut high-density foam inside reinforced Pan-India wooden crates. Simply share a continuous unboxing video within 48 hours of delivery for a free priority replacement if any damage occurs."
    ],
    [
      "Do you support custom wedding monograms and bulk corporate gifting?",
      "Yes! From 10 gift boxes upward, we offer brushed-brass monogram inlays, laser-etched crests, velvet-lined rigid presentation trunks, and coordinated venue delivery."
    ],
    [
      "How should I clean and care for natural Makrana or Onyx marble?",
      "Wipe with a soft damp microfiber cloth and mild pH-neutral soap. Avoid vinegar, lemon juice, or harsh acid bathroom cleaners."
    ],
    [
      "Can interior architects book a live video walkthrough of marble slabs?",
      "Yes — message us via WhatsApp Concierge or the Contact Us form to schedule a real-time video inspection at our Udaipur yard."
    ]
  ];
  const managedItems = (settings.faq_items_content || "")
    .split("\n")
    .map((line) => line.split("|").map((part) => part.trim()))
    .filter((item) => item.length >= 2 && item[0] && item[1]);
  const items = managedItems.length ? managedItems : defaultItems;

  return (
    <>
      <PageIntro
        eyebrow="Frequently Asked Questions"
        title={settings.faq_heading || "Craft, Care & Safe Delivery"}
        copy={
          settings.faq_intro ||
          "Everything you need to know about owning solid handcrafted marble and custom wedding gifting."
        }
      />
      <section className="site-container max-w-4xl py-14">
        <Accordion type="single" collapsible>
          {items.map(([question, answer], index) => (
            <AccordionItem value={`item-${index}`} key={question}>
              <AccordionTrigger className="text-left font-display text-2xl text-[#222222]">
                {question}
              </AccordionTrigger>
              <AccordionContent className="max-w-3xl text-sm leading-7 text-[#6E6A64]">
                {answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </>
  );
}

export function CareGuidePage() {
  const { settings } = useCurrency();
  usePageMeta({
    title: "Marble Stone Care Guide | Citrine Marbles",
    description: "Practical habits for keeping your solid Makrana, Onyx & Marquina marble radiant."
  });
  return (
    <>
      <PageIntro
        eyebrow="Returns & Stone Care"
        title={settings.care_heading || "Caring for Solid Natural Marble"}
        copy={
          settings.care_intro ||
          "Simple everyday habits preserve the cool luster and natural mineral patina of solid marble for decades."
        }
      />
      <section className="site-container grid gap-6 py-14 md:grid-cols-3">
        {[
          [
            Sparkles,
            settings.care_card_1_title || "Gentle Daily Wiping",
            settings.care_card_1_body ||
              "Wipe gently using warm water, a soft microfiber cloth, and neutral pH mild soap."
          ],
          [
            ShieldCheck,
            settings.care_card_2_title || "Avoid Acidic Cleaners",
            settings.care_card_2_body ||
              "Keep lemon, vinegar, bleach, and abrasive scrubbers away from polished marble surfaces."
          ],
          [
            Gem,
            settings.care_card_3_title || "Natural Sealing & Patina",
            settings.care_card_3_body ||
              "Every wash basin and bowl ships pre-sealed; wipe excess standing water dry after heavy use."
          ]
        ].map(([Icon, title, copy]) => (
          <article key={String(title)} className="border border-[#EFEAE1] bg-[#FAF8F4] p-8">
            <Icon className="h-6 w-6 text-[#B89B72]" />
            <h2 className="mt-6 font-display text-3xl text-[#222222]">{String(title)}</h2>
            <p className="mt-3 text-sm leading-7 text-[#6E6A64]">{String(copy)}</p>
          </article>
        ))}
      </section>
    </>
  );
}

export function PolicyPage({ kind }: { kind: "shipping" | "terms" | "privacy" }) {
  const { settings } = useCurrency();
  const { openPreferences } = useAnalytics();
  const content =
    kind === "shipping"
      ? settings.shipping_returns_content
      : kind === "terms"
        ? settings.terms_content
        : settings.privacy_content;

  const title =
    kind === "shipping"
      ? "Breakage-Free Shipping & Returns"
      : kind === "terms"
        ? "Terms & Conditions"
        : "Privacy Policy";

  usePageMeta({
    title: `${title} | Citrine Marbles`,
    description: "Citrine Marbles shipping, packaging, returns, terms and privacy information."
  });

  if (kind === "shipping") {
    const whatsappUrl = buildConciergeWhatsappLink(
      settings,
      "Hello Citrine Marbles, I have a question regarding shipping or an unboxing replacement."
    );
    return (
      <>
        <PageIntro
          eyebrow="Shipping & Guarantee"
          title="100% Breakage-Free Delivery Guarantee"
          copy="Custom molded foam + Pan-India timber crating engineered for fragile natural stone."
        />
        <section className="site-container max-w-4xl py-14 space-y-6">
          <div className="border border-[#EFEAE1] bg-[#FAF8F4] p-7">
            <h2 className="font-display text-2xl text-[#222222]">Safe Wooden Crate Shipping</h2>
            <p className="mt-2 text-sm leading-7 text-[#6E6A64]">
              {settings.shipping_policy_content ||
                content ||
                "Ready-to-ship decor pieces dispatch within 48–72 hours across India inside double-walled foam boxes and timber crates for heavy wash basins."}
            </p>
          </div>
          <div className="border border-[#EFEAE1] bg-[#FAF8F4] p-7">
            <h2 className="font-display text-2xl text-[#222222]">Zero-Hassle Damage Replacement</h2>
            <p className="mt-2 text-sm leading-7 text-[#6E6A64]">
              {settings.returns_refunds_content ||
                "If any piece experiences transit breakage, send an unboxing video within 48 hours of delivery and we dispatch a complimentary replacement immediately."}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 pt-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-[#B89B72] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white"
            >
              Contact Support on WhatsApp
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageIntro
        eyebrow="Information"
        title={title}
        copy="Citrine Marbles storefront terms, customer inquiry privacy, and cookie preferences."
      />
      <section className="site-container max-w-4xl py-14">
        <div className="whitespace-pre-wrap text-sm leading-7 text-[#6E6A64]">
          {content || "Policies can be customized by the administrator in Site Settings."}
        </div>
        {kind === "privacy" && (
          <div className="mt-8 border border-[#EFEAE1] bg-[#FAF8F4] p-6">
            <h2 className="font-display text-2xl text-[#222222]">Analytics &amp; Privacy Choices</h2>
            <p className="mt-2 text-sm leading-6 text-[#6E6A64]">
              Citrinemarbles uses first-party analytics only with your consent, without storing raw IP addresses.
            </p>
            <Button type="button" variant="outline" className="mt-4" onClick={openPreferences}>
              Manage Privacy Preferences
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
