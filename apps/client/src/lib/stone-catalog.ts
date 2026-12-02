import type { ProductSummary, StoreSettings } from "@/lib/storefront";

export type StoneFamily =
  | "All"
  | "Italian Marble"
  | "Indian Marble"
  | "Exotic Onyx"
  | "Granite";

export type AtelierCategoryTab =
  | "All"
  | "Architectural Slabs (Italian & Indian)"
  | "Exotic Onyx & Granite"
  | "Marble Handicrafts & Decor"
  | "Bespoke Inlay & Temple Art";

export type StoneFinish = "Mirror Polish" | "Honed" | "Brass Inlay" | "Leather";

export type StoneApplication =
  | "Flooring"
  | "Countertops"
  | "Wall Cladding"
  | "Architectural Décor"
  | "Temple & Heritage Inlay";

export type StoneShowcaseItem = {
  id: string;
  name: string;
  slug?: string;
  family: Exclude<StoneFamily, "All">;
  atelierTab: Exclude<AtelierCategoryTab, "All">;
  subtitle: string;
  description: string;
  origin: string;
  thickness: string;
  finishes: StoneFinish[];
  defaultFinish: StoneFinish;
  applications: StoneApplication[];
  priceHintCents: number;
  priceUnit: string;
  image?: string;
  focalX?: number;
  focalY?: number;
  swatchGradient: string;
  veinColor: string;
  veinAccent: string;
  dimensions?: string;
  weightGrams?: number | null;
  isLiveProduct?: boolean;
  product?: ProductSummary;
};

export const STONE_FAMILIES: StoneFamily[] = [
  "All",
  "Italian Marble",
  "Indian Marble",
  "Exotic Onyx",
  "Granite"
];

export const ATELIER_TABS: AtelierCategoryTab[] = [
  "All",
  "Architectural Slabs (Italian & Indian)",
  "Exotic Onyx & Granite",
  "Marble Handicrafts & Decor",
  "Bespoke Inlay & Temple Art"
];

export const ARCHITECTURAL_STONES: StoneShowcaseItem[] = [
  {
    id: "stone-statuario-venato",
    name: "Statuario Venato Imperial",
    family: "Italian Marble",
    atelierTab: "Architectural Slabs (Italian & Indian)",
    subtitle: "Crisp milky-white field with dramatic charcoal & gold veining",
    description:
      "Quarried in the Apuan Alps of Carrara, Statuario Venato is prized by architects for book-matched feature walls, double-height foyers, and sculptural kitchen islands.",
    origin: "Carrara, Italy",
    thickness: "18 mm / 20 mm / 30 mm Slabs",
    finishes: ["Mirror Polish", "Honed", "Leather"],
    defaultFinish: "Mirror Polish",
    applications: ["Flooring", "Countertops", "Wall Cladding"],
    priceHintCents: 3800,
    priceUnit: "per sq. ft. (indicative)",
    swatchGradient:
      "linear-gradient(135deg, #fbfaf7 0%, #efede8 45%, #f7f5f0 75%, #e5e0d8 100%)",
    veinColor: "rgba(58, 56, 52, 0.36)",
    veinAccent: "rgba(200, 164, 93, 0.42)"
  },
  {
    id: "stone-calacatta-oro",
    name: "Calacatta Borghini Gold",
    family: "Italian Marble",
    atelierTab: "Architectural Slabs (Italian & Indian)",
    subtitle: "Luminous alabaster canvas ribboned with warm champagne-amber veins",
    description:
      "An iconic architectural stone pairing ivory translucency with soft taupe and antique-gold mineral movement—ideal for bespoke vanities, hearths, and gallery floors.",
    origin: "Carrara, Italy",
    thickness: "18 mm / 20 mm Slabs",
    finishes: ["Mirror Polish", "Honed"],
    defaultFinish: "Mirror Polish",
    applications: ["Countertops", "Wall Cladding", "Flooring"],
    priceHintCents: 4400,
    priceUnit: "per sq. ft. (indicative)",
    swatchGradient:
      "linear-gradient(145deg, #fcfaf5 0%, #f3ece0 50%, #faf7f2 100%)",
    veinColor: "rgba(148, 120, 74, 0.4)",
    veinAccent: "rgba(200, 164, 93, 0.58)"
  },
  {
    id: "stone-makrana-albeta",
    name: "Makrana Albeta Heritage",
    family: "Indian Marble",
    atelierTab: "Architectural Slabs (Italian & Indian)",
    subtitle: "Timeless Rajasthani calcite marble with crystalline depth",
    description:
      "Celebrated across centuries of royal Indian architecture, Makrana Albeta offers exceptional density, low porosity, and a luminous satin patina that ages gracefully.",
    origin: "Makrana, Rajasthan, India",
    thickness: "16 mm / 18 mm / Custom Blocks",
    finishes: ["Mirror Polish", "Honed", "Leather"],
    defaultFinish: "Honed",
    applications: ["Flooring", "Wall Cladding", "Architectural Décor"],
    priceHintCents: 2400,
    priceUnit: "per sq. ft. (indicative)",
    swatchGradient:
      "linear-gradient(125deg, #f8f6f1 0%, #ebe5da 52%, #f4f1ea 100%)",
    veinColor: "rgba(116, 105, 92, 0.32)",
    veinAccent: "rgba(200, 164, 93, 0.35)"
  },
  {
    id: "stone-udaipur-emerald",
    name: "Udaipur Aravali Verde",
    family: "Indian Marble",
    atelierTab: "Architectural Slabs (Italian & Indian)",
    subtitle: "Deep botanical serpentinite green laced with silver-ivory calcite",
    description:
      "Sourced from the Aravali belt near Udaipur, this richly figured green stone anchors moody powder rooms, statement bar tops, and artisanal carved vessels.",
    origin: "Udaipur, Rajasthan, India",
    thickness: "18 mm / 20 mm Slabs",
    finishes: ["Mirror Polish", "Honed", "Leather"],
    defaultFinish: "Leather",
    applications: ["Wall Cladding", "Countertops", "Flooring"],
    priceHintCents: 1950,
    priceUnit: "per sq. ft. (indicative)",
    swatchGradient:
      "linear-gradient(135deg, #1d2f27 0%, #273e33 48%, #16231d 100%)",
    veinColor: "rgba(229, 224, 214, 0.36)",
    veinAccent: "rgba(200, 164, 93, 0.44)"
  },
  {
    id: "stone-citrine-onyx",
    name: "Honey Citrine Backlit Onyx",
    family: "Exotic Onyx",
    atelierTab: "Exotic Onyx & Granite",
    subtitle: "Translucent amber-gold banded onyx crafted for illuminated walls",
    description:
      "Our namesake signature stone: crystalline honey and champagne bands glow softly when backlit, transforming reception desks, bars, and feature niches into luminous art.",
    origin: "Curated Exotic Onyx Lots",
    thickness: "18 mm Translucent Slabs",
    finishes: ["Mirror Polish", "Honed"],
    defaultFinish: "Mirror Polish",
    applications: ["Wall Cladding", "Architectural Décor", "Countertops"],
    priceHintCents: 4900,
    priceUnit: "per sq. ft. (indicative)",
    swatchGradient:
      "linear-gradient(135deg, #f3dfb6 0%, #d4a758 46%, #f9ebd0 76%, #b8843b 100%)",
    veinColor: "rgba(130, 82, 26, 0.36)",
    veinAccent: "rgba(255, 250, 235, 0.68)"
  },
  {
    id: "stone-ivory-onyx",
    name: "Alabaster Cloud Onyx",
    family: "Exotic Onyx",
    atelierTab: "Exotic Onyx & Granite",
    subtitle: "Etheric cream & champagne cloud striations with luminous translucency",
    description:
      "A serene translucent onyx prized for backlit spa walls, powder room monoliths, and bespoke architectural light-panels with understated mineral warmth.",
    origin: "Selected Imported & Rajasthan Lots",
    thickness: "18 mm / 20 mm Slabs",
    finishes: ["Mirror Polish", "Honed"],
    defaultFinish: "Mirror Polish",
    applications: ["Wall Cladding", "Countertops", "Architectural Décor"],
    priceHintCents: 4500,
    priceUnit: "per sq. ft. (indicative)",
    swatchGradient:
      "linear-gradient(135deg, #faf4e8 0%, #eadac0 50%, #f6efe2 100%)",
    veinColor: "rgba(165, 132, 76, 0.32)",
    veinAccent: "rgba(255, 255, 255, 0.65)"
  },
  {
    id: "stone-obsidian-granite",
    name: "Nero Assoluto Brushed",
    family: "Granite",
    atelierTab: "Exotic Onyx & Granite",
    subtitle: "Ultra-dense obsidian-black granite with tactile leather micro-relief",
    description:
      "Engineered by nature for high-traffic architectural floors, chef's countertops, and exterior facades—virtually impervious to heat, etching, and heavy wear.",
    origin: "Telangana & Karnataka, India",
    thickness: "20 mm / 30 mm Slabs",
    finishes: ["Leather", "Honed", "Mirror Polish"],
    defaultFinish: "Leather",
    applications: ["Countertops", "Flooring", "Wall Cladding"],
    priceHintCents: 1650,
    priceUnit: "per sq. ft. (indicative)",
    swatchGradient:
      "linear-gradient(140deg, #161616 0%, #262524 55%, #121212 100%)",
    veinColor: "rgba(200, 164, 93, 0.24)",
    veinAccent: "rgba(255, 255, 255, 0.14)"
  },
  {
    id: "stone-kashmir-gold",
    name: "Imperial Champagne Granite",
    family: "Granite",
    atelierTab: "Exotic Onyx & Granite",
    subtitle: "Warm golden-ochre mineral matrix flecked with garnet & quartz",
    description:
      "Balanced warm tones and exceptional compressive strength make this architectural granite a refined choice for expansive hospitality lobbies and outdoor kitchens.",
    origin: "Madurai & South India Quarries",
    thickness: "20 mm / 30 mm Slabs",
    finishes: ["Mirror Polish", "Leather", "Honed"],
    defaultFinish: "Mirror Polish",
    applications: ["Countertops", "Flooring", "Wall Cladding"],
    priceHintCents: 1850,
    priceUnit: "per sq. ft. (indicative)",
    swatchGradient:
      "linear-gradient(135deg, #d7c3a0 0%, #baa079 50%, #e1d1b5 100%)",
    veinColor: "rgba(74, 58, 41, 0.32)",
    veinAccent: "rgba(255, 248, 232, 0.42)"
  },
  {
    id: "stone-parchin-kari-inlay",
    name: "Parchin Kari Brass & Pearl Inlay",
    family: "Indian Marble",
    atelierTab: "Bespoke Inlay & Temple Art",
    subtitle: "Hand-chiseled Makrana marble inlaid with brushed brass & mother-of-pearl",
    description:
      "Inspired by Mewar royal ateliers, master karigars carve botanical geometries directly into Makrana marble before setting flush brass filaments and iridescent shell.",
    origin: "Udaipur Atelier · Makrana Base",
    thickness: "18 mm / 25 mm Custom Medallions & Panels",
    finishes: ["Brass Inlay", "Mirror Polish", "Honed"],
    defaultFinish: "Brass Inlay",
    applications: ["Temple & Heritage Inlay", "Wall Cladding", "Flooring"],
    priceHintCents: 6800,
    priceUnit: "per sq. ft. (bespoke)",
    swatchGradient:
      "linear-gradient(135deg, #faf7f0 0%, #e9e0cf 50%, #f5efe4 100%)",
    veinColor: "rgba(200, 164, 93, 0.72)",
    veinAccent: "rgba(116, 105, 92, 0.35)"
  },
  {
    id: "stone-makrana-temple-mandap",
    name: "Carved Makrana Mandap & Pooja Arch",
    family: "Indian Marble",
    atelierTab: "Bespoke Inlay & Temple Art",
    subtitle: "CNC-engineered & hand-finished sacred sanctuary arches and pillars",
    description:
      "Custom temple sanctums, lotus jharokha arches, and serene pooja backdrops uniting CNC structural accuracy with generations of Udaipur hand-carving.",
    origin: "Makrana, Rajasthan · Carved in Udaipur",
    thickness: "30 mm – 120 mm Architectural Blocks",
    finishes: ["Honed", "Brass Inlay", "Mirror Polish"],
    defaultFinish: "Honed",
    applications: ["Temple & Heritage Inlay", "Architectural Décor", "Wall Cladding"],
    priceHintCents: 9500,
    priceUnit: "per sq. ft. (commissioned)",
    swatchGradient:
      "linear-gradient(135deg, #fdfbf7 0%, #ede6d8 52%, #f8f4ec 100%)",
    veinColor: "rgba(180, 145, 78, 0.45)",
    veinAccent: "rgba(65, 58, 49, 0.25)"
  }
];

export type RoyalGiftingItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  highlight: string;
  material: string;
  finish: StoneFinish;
  moq: string;
  image: string;
  stoneSpec: StoneShowcaseItem;
};

export const ROYAL_GIFTING_COLLECTION: RoyalGiftingItem[] = [
  {
    id: "gift-royal-platters",
    name: "Handcrafted Scalloped Marble Platters",
    category: "Trousseau & Tableware",
    description:
      "Generous statement serving platters hand-turned in Udaipur with fluted or beveled edges for destination weddings and milestone hosting.",
    highlight: "Gold-foiled keepsake sleeve",
    material: "Makrana White & Banswara Marble",
    finish: "Honed",
    moq: "Single Piece & Bulk Sets (25+)",
    image: "/assets/slots/home.hero.jpg",
    stoneSpec: {
      id: "gift-royal-platters",
      name: "Handcrafted Scalloped Marble Platters",
      family: "Indian Marble",
      atelierTab: "Marble Handicrafts & Decor",
      subtitle: "Fluted royal serving platter hand-finished in Udaipur",
      description:
        "Signature Citrine Marbles gifting platter carved from solid Rajasthan marble, optionally monogrammed in brushed brass or gold leaf.",
      origin: "Udaipur Atelier, Rajasthan",
      thickness: "30 cm / 35 cm Diameter · 24 mm Rim",
      finishes: ["Honed", "Mirror Polish", "Brass Inlay"],
      defaultFinish: "Honed",
      applications: ["Architectural Décor"],
      priceHintCents: 12900,
      priceUnit: "per platter",
      image: "/assets/slots/home.hero.jpg",
      swatchGradient: "linear-gradient(135deg, #f8f6f2 0%, #e7dfd1 100%)",
      veinColor: "rgba(200, 164, 93, 0.5)",
      veinAccent: "rgba(46, 41, 35, 0.25)"
    }
  },
  {
    id: "gift-inlay-trays",
    name: "Mother-of-Pearl & Brass Inlay Trays",
    category: "Heritage Inlay",
    description:
      "Parchin Kari trays inlaid with luminous mother-of-pearl florals and brushed brass borders—crafted as heirloom wedding favors and VIP hampers.",
    highlight: "Traditional Parchin Kari work",
    material: "Makrana Marble · Brass · Shell",
    finish: "Brass Inlay",
    moq: "Minimum 10 sets for custom motifs",
    image: "/assets/slots/about.craftsmanship.jpg",
    stoneSpec: ARCHITECTURAL_STONES[8]
  },
  {
    id: "gift-monogram-coasters",
    name: "Personalized Monogrammed Coasters",
    category: "Custom Engraving",
    description:
      "Set of four or six octagonal marble coasters precision-engraved with couple monograms, family crests, or corporate insignia in champagne gold.",
    highlight: "Laser & CNC crest engraving",
    material: "Italian Carrara or Udaipur Green Marble",
    finish: "Brass Inlay",
    moq: "Bulk Wedding & Corporate Lots (50+ sets)",
    image: "/assets/slots/home.hero.jpg",
    stoneSpec: {
      id: "gift-monogram-coasters",
      name: "Personalized Monogrammed Coasters (Set of 4)",
      family: "Italian Marble",
      atelierTab: "Bespoke Inlay & Temple Art",
      subtitle: "Custom brass-inlaid & monogrammed marble coaster ensemble",
      description:
        "Precision-milled marble coasters backed with natural cork and finished with custom couple initials or corporate marks.",
      origin: "Udaipur Craft Studio",
      thickness: "10 cm × 10 cm × 12 mm",
      finishes: ["Brass Inlay", "Mirror Polish", "Honed"],
      defaultFinish: "Brass Inlay",
      applications: ["Architectural Décor", "Temple & Heritage Inlay"],
      priceHintCents: 6500,
      priceUnit: "per boxed set",
      swatchGradient: "linear-gradient(135deg, #fbfaf7 0%, #e9e1d4 100%)",
      veinColor: "rgba(200, 164, 93, 0.68)",
      veinAccent: "rgba(58, 56, 52, 0.25)"
    }
  },
  {
    id: "gift-diyas-candle",
    name: "Marble Diyas & Carved Candle Holders",
    category: "Ceremonial Ambience",
    description:
      "Lotus-petal diyas, conch votives, and fluted marble pillar holders designed for sangeet soirées, Diwali gifting, and sacred home altars.",
    highlight: "Heat-safe solid carved stone",
    material: "Makrana Albeta & Honey Onyx",
    finish: "Mirror Polish",
    moq: "Available individually or in 50+ hamper lots",
    image: "/assets/slots/about.craftsmanship.jpg",
    stoneSpec: ARCHITECTURAL_STONES[4]
  },
  {
    id: "gift-trousseau-boxes",
    name: "Custom Trousseau & Corporate Gift Boxes",
    category: "Presentation Atelier",
    description:
      "Velvet-lined walnut and rigid archival presentation trunks tailored with custom foam cavities, wax-sealed cards, and pan-India insured dispatch.",
    highlight: "Velvet & teak presentation boxes",
    material: "Solid Marble Objects · Velvet/Wood Box",
    finish: "Honed",
    moq: "Bespoke curation from 20 to 1,000+ boxes",
    image: "/assets/slots/home.hero.jpg",
    stoneSpec: ARCHITECTURAL_STONES[2]
  }
];

export const CRAFT_PILLARS = [
  {
    step: "01",
    title: "Ethical Quarry Sourcing",
    subtitle: "Makrana · Kishangarh · Carrara",
    description:
      "Hand-selecting rare architectural blocks directly from Makrana, Kishangarh, and Carrara quarries—vetting structural density, vein continuity, and ethical extraction."
  },
  {
    step: "02",
    title: "Master Artisan Hand-Carving & Inlay",
    subtitle: "Traditional Parchin Kari Heritage",
    description:
      "Generations-old Udaipur karigars sculpt scalloped edges, sacred motifs, and intricate Parchin Kari inlays using brushed brass and semi-precious natural stones."
  },
  {
    step: "03",
    title: "Precision CNC & Mirror Polishing",
    subtitle: "Architectural Tolerance & Luster",
    description:
      "Multi-axis CNC profiling achieves hairline-accurate joinery, followed by multi-stage diamond honing and mirror polishing for glass-like depth."
  },
  {
    step: "04",
    title: "White-Glove Packaging & Delivery",
    subtitle: "Zero-Damage Crate Engineering",
    description:
      "Every slab, sculpture, and gift box is cushioned in custom high-density foam inside ISPM-ready timber crates for insured pan-India and global transit."
  }
];

export function inferStoneMeta(product: ProductSummary): StoneShowcaseItem {
  const haystack = `${product.name} ${product.material} ${product.categoryName} ${product.summary}`.toLowerCase();
  let family: Exclude<StoneFamily, "All"> = "Indian Marble";
  let atelierTab: Exclude<AtelierCategoryTab, "All"> = "Marble Handicrafts & Decor";
  let origin = "Udaipur & Makrana, Rajasthan";

  if (/italian|carrara|statuario|calacatta/.test(haystack)) {
    family = "Italian Marble";
    origin = "Carrara, Italy (Finished in Udaipur)";
  } else if (/granite|basalt|black stone/.test(haystack)) {
    family = "Granite";
    origin = "Indian Architectural Quarries";
  } else if (/onyx|quartz|citrine|translucent/.test(haystack)) {
    family = "Exotic Onyx";
    origin = "Curated Onyx & Rajasthan Stone";
  }

  if (/inlay|temple|pooja|diya|conch|parchin|idol|brass/.test(haystack)) {
    atelierTab = "Bespoke Inlay & Temple Art";
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    family,
    atelierTab,
    subtitle: product.summary || product.categoryName,
    description: product.description || product.summary,
    origin,
    thickness: product.dimensions || "Hand-carved solid stone",
    finishes: ["Mirror Polish", "Honed", "Brass Inlay", "Leather"],
    defaultFinish: "Honed",
    applications: ["Architectural Décor", "Countertops", "Wall Cladding"],
    priceHintCents: product.priceCents,
    priceUnit: "per piece",
    image: product.coverImage || "/assets/slots/home.hero.jpg",
    focalX: product.focalX,
    focalY: product.focalY,
    swatchGradient:
      "linear-gradient(135deg, #f5f1ea 0%, #e5ddd0 52%, #f8f6f2 100%)",
    veinColor: "rgba(116, 105, 92, 0.28)",
    veinAccent: "rgba(200, 164, 93, 0.38)",
    dimensions: product.dimensions,
    weightGrams: product.weightGrams,
    isLiveProduct: true,
    product
  };
}

export function buildWhatsAppHref(settings: StoreSettings, message: string): string | null {
  const encoded = encodeURIComponent(message);
  const customUrl = settings.whatsapp_url?.trim();
  if (customUrl && customUrl.startsWith("https://")) {
    const separator = customUrl.includes("?") ? "&" : "?";
    return customUrl.includes("text=") ? customUrl : `${customUrl}${separator}text=${encoded}`;
  }
  const phoneDigits = (settings.contact_phone || "").replace(/\D/g, "");
  if (phoneDigits.length >= 8) {
    return `https://wa.me/${phoneDigits}?text=${encoded}`;
  }
  return null;
}

export const ESTIMATE_RATE_BY_FAMILY_CENTS: Record<Exclude<StoneFamily, "All">, number> = {
  "Italian Marble": 3900,
  "Indian Marble": 2200,
  "Exotic Onyx": 4700,
  Granite: 1750
};

export const FINISH_MULTIPLIER: Record<StoneFinish, number> = {
  "Mirror Polish": 1,
  Honed: 1.06,
  "Brass Inlay": 1.24,
  Leather: 1.12
};
