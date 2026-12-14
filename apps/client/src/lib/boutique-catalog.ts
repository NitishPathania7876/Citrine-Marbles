import type { ProductSummary, StoreSettings } from "@/lib/storefront";
import { buildWhatsAppHref } from "@/lib/stone-catalog";

export type BoutiqueCollectionSlug =
  | "marble-wash-basins"
  | "handcrafted-marble-bowls"
  | "marble-decorative-trays"
  | "marble-bathroom-sets"
  | "mandir-urli-decor"
  | "architectural-marble-slabs"
  | "wedding-trousseau-gifts"
  | "corporate-gifting";

export type StoneColorFilter =
  | "White Makrana"
  | "Black Marquina"
  | "Green Onyx"
  | "Pink Marble";

export type FinishFilter = "Polished" | "Honed" | "Fluted";

export type GiftBudgetTier =
  | "under-1500"
  | "under-3000"
  | "under-5000"
  | "luxury-hampers";

export type BoutiqueVariant = {
  id: string;
  label: string;
  size: string;
  finish: FinishFilter;
  priceInr: number;
  compareAtInr: number;
};

export type BoutiqueProduct = {
  id: string;
  slug: string;
  name: string;
  categorySlug: BoutiqueCollectionSlug;
  categoryLabel: string;
  subtitle: string;
  description: string;
  stoneColor: StoneColorFilter;
  finish: FinishFilter;
  primaryImage: string;
  secondaryImage: string;
  gallery: Array<{ src: string; alt: string; label: string }>;
  regularPriceInr: number;
  salePriceInr: number;
  isBestSeller?: boolean;
  isOnSale?: boolean;
  isGiftEligible?: boolean;
  giftTag?: "Wedding & Trousseau" | "Corporate Gifting" | "Festive & Housewarming";
  badgeText?: string;
  dimensions: string;
  weight: string;
  leadTime: string;
  origin: string;
  variants: BoutiqueVariant[];
  careNotes: string[];
};

export const SHOWCASE_IMAGES = {
  hero: "/assets/showcase/hero-sunlit-interior.jpg",
  bowl: "/assets/showcase/fluted-marble-bowl.jpg",
  basin: "/assets/showcase/scallop-wash-basin.jpg",
  urli: "/assets/showcase/lotus-marble-urli.jpg",
  tray: "/assets/showcase/handcrafted-marble-tray.jpg",
  bath: "/assets/showcase/marble-bathroom-set.jpg",
  gift: "/assets/showcase/wedding-gifting-hamper.jpg",
  atelier: "/assets/showcase/artisan-carving-studio.jpg",
  lotusCatchall: "/assets/slots/home.hero.jpg",
  carvedBowlAlt: "/assets/slots/about.craftsmanship.jpg"
} as const;

export function formatInr(amountInr: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Math.round(amountInr));
}

export const TRUST_BAR_ITEMS = [
  "Shop Confidently with a 100% Breakage-Free Delivery Guarantee",
  "Pan-India Safe Wooden Crate Shipping",
  "Custom Wedding & Corporate Gifting Available"
];

export type CollectionOverview = {
  slug: BoutiqueCollectionSlug;
  routeSlug: string;
  title: string;
  shortTitle: string;
  description: string;
  image: string;
};

export const BOUTIQUE_COLLECTIONS: CollectionOverview[] = [
  {
    slug: "handcrafted-marble-bowls",
    routeSlug: "bowls",
    title: "Handcrafted Marble Bowls",
    shortTitle: "Marble Bowls",
    description: "Fluted, lotus-carved, and ribbed centerpiece bowls hand-turned from single Makrana & Onyx blocks.",
    image: SHOWCASE_IMAGES.bowl
  },
  {
    slug: "marble-wash-basins",
    routeSlug: "marble-wash-basins",
    title: "Marble Wash Basins",
    shortTitle: "Wash Basins",
    description: "Scalloped and architectural pedestal vessel sinks calibrated with waterproof sealing for signature powder rooms.",
    image: SHOWCASE_IMAGES.basin
  },
  {
    slug: "marble-decorative-trays",
    routeSlug: "decorative-trays",
    title: "Marble Decorative Trays",
    shortTitle: "Decorative Trays",
    description: "Bevel-rimmed coffee table platters, vanity trays, and champagne-brass handled serving slabs.",
    image: SHOWCASE_IMAGES.tray
  },
  {
    slug: "marble-bathroom-sets",
    routeSlug: "bath-accessories",
    title: "Marble Bathroom Sets",
    shortTitle: "Bathroom Sets",
    description: "Coordinated natural stone dispensers, tumblers, vanity trays, and soap dishes for calm spa spaces.",
    image: SHOWCASE_IMAGES.bath
  },
  {
    slug: "mandir-urli-decor",
    routeSlug: "mandir-urli-decor",
    title: "Mandir & Urli Decor",
    shortTitle: "Mandir & Urlis",
    description: "Sacred lotus-carved water urlis, pooja chowkis, and diyas carved with devotional precision.",
    image: SHOWCASE_IMAGES.urli
  },
  {
    slug: "wedding-trousseau-gifts",
    routeSlug: "wedding-event-gifts",
    title: "Wedding & Festive Gifts",
    shortTitle: "Wedding & Gifts",
    description: "Monogram-ready marble hampers and heirloom keepsakes presented in rigid champagne velvet gift boxes.",
    image: SHOWCASE_IMAGES.gift
  },
  {
    slug: "architectural-marble-slabs",
    routeSlug: "architectural-marble-slabs",
    title: "Architectural Marble Slabs",
    shortTitle: "Marble Slabs",
    description: "Book-matched Italian Statuario, Makrana Albeta, and translucent Honey Onyx lots for residences & hospitality.",
    image: SHOWCASE_IMAGES.hero
  }
];

export const BOUTIQUE_PRODUCTS: BoutiqueProduct[] = [
  {
    id: "bm-fluted-bowl",
    slug: "fluted-white-marble-bowl",
    name: "Fluted White Marble Bowl",
    categorySlug: "handcrafted-marble-bowls",
    categoryLabel: "Handcrafted Marble Bowls",
    subtitle: "Hand-fluted solid Makrana centerpiece bowl with soft satin bevel",
    description:
      "Hand-carved in Udaipur from a single block of high-density Makrana white marble, this fluted bowl brings tactile vertical cadence to dining tables, kitchen islands, and foyers.",
    stoneColor: "White Makrana",
    finish: "Fluted",
    primaryImage: SHOWCASE_IMAGES.bowl,
    secondaryImage: SHOWCASE_IMAGES.carvedBowlAlt,
    gallery: [
      { src: SHOWCASE_IMAGES.bowl, alt: "Fluted White Marble Bowl studio front view", label: "Studio Front" },
      { src: SHOWCASE_IMAGES.carvedBowlAlt, alt: "Fluted White Marble Bowl interior grain detail", label: "Carving Detail" },
      { src: SHOWCASE_IMAGES.hero, alt: "Fluted White Marble Bowl styled in sunlit interior", label: "In Interior" }
    ],
    regularPriceInr: 3800,
    salePriceInr: 2850,
    isBestSeller: true,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Festive & Housewarming",
    badgeText: "Sale",
    dimensions: "22 cm Diameter × 9 cm Height",
    weight: "2.1 kg",
    leadTime: "Dispatches in 48 hours",
    origin: "Makrana Quarry · Hand-turned in Udaipur",
    variants: [
      { id: "v-fluted-8-honed", label: "8\" Bowl · Fluted", size: "8 inch", finish: "Fluted", priceInr: 2850, compareAtInr: 3800 },
      { id: "v-fluted-10-polished", label: "10\" Centerpiece · Polished", size: "10 inch", finish: "Polished", priceInr: 3650, compareAtInr: 4600 },
      { id: "v-fluted-12-honed", label: "12\" Grand · Honed", size: "12 inch", finish: "Honed", priceInr: 4450, compareAtInr: 5400 }
    ],
    careNotes: [
      "Wipe with a soft damp microfiber cloth after display or dry-fruit serving.",
      "Avoid vinegar, lemon juice, or acidic cleaners on calcium-based marble.",
      "Pre-sealed with food-safe matte stone protector before dispatch."
    ]
  },
  {
    id: "bm-scallop-basin",
    slug: "scallop-marble-wash-basin",
    name: "Scallop Marble Wash Basin",
    categorySlug: "marble-wash-basins",
    categoryLabel: "Marble Wash Basins",
    subtitle: "Architectural scalloped vessel sink with chamfered drainage core",
    description:
      "Carved from monolithic Rajasthan white marble with rhythmic scalloped flutes around the exterior wall, finished inside with a mirror polish for effortless daily water runoff.",
    stoneColor: "White Makrana",
    finish: "Honed",
    primaryImage: SHOWCASE_IMAGES.basin,
    secondaryImage: SHOWCASE_IMAGES.bath,
    gallery: [
      { src: SHOWCASE_IMAGES.basin, alt: "Scallop Marble Wash Basin installed on limestone vanity", label: "Vanity View" },
      { src: SHOWCASE_IMAGES.bath, alt: "Scallop Marble Wash Basin paired bathroom stone aesthetic", label: "Stone Pairing" },
      { src: SHOWCASE_IMAGES.atelier, alt: "Artisan hand finishing Makrana stone", label: "Atelier Finish" }
    ],
    regularPriceInr: 24500,
    salePriceInr: 18900,
    isBestSeller: true,
    isOnSale: true,
    badgeText: "Sale",
    dimensions: "42 cm Diameter × 14.5 cm Height (Standard 45mm Drain)",
    weight: "14.5 kg",
    leadTime: "7–10 business days in custom timber crate",
    origin: "Makrana Albeta Block · CNC & Hand-finished",
    variants: [
      { id: "v-basin-16-honed", label: "16\" Vanity · Honed", size: "16 inch", finish: "Honed", priceInr: 18900, compareAtInr: 24500 },
      { id: "v-basin-18-polished", label: "18\" Powder Room · Polished", size: "18 inch", finish: "Polished", priceInr: 21800, compareAtInr: 27900 },
      { id: "v-basin-20-fluted", label: "20\" Statement · Fluted", size: "20 inch", finish: "Fluted", priceInr: 24900, compareAtInr: 31000 }
    ],
    careNotes: [
      "Pre-treated with commercial hydro-oleophobic nano-sealer for wet zones.",
      "Clean weekly with warm water and neutral pH liquid soap.",
      "Includes standard Indian/international waste coupling sizing guide."
    ]
  },
  {
    id: "bm-lotus-urli",
    slug: "lotus-flower-marble-urli",
    name: "Lotus Flower Marble Urli",
    categorySlug: "mandir-urli-decor",
    categoryLabel: "Mandir & Urli Decor",
    subtitle: "Twelve-petal hand-sculpted lotus sanctuary bowl for mandirs & foyers",
    description:
      "Each overlapping petal is individually hand-chiseled and smoothed to capture morning light and floating jasmine blossoms in tranquil Indian entryways and pooja rooms.",
    stoneColor: "White Makrana",
    finish: "Honed",
    primaryImage: SHOWCASE_IMAGES.urli,
    secondaryImage: SHOWCASE_IMAGES.lotusCatchall,
    gallery: [
      { src: SHOWCASE_IMAGES.urli, alt: "Lotus Flower Marble Urli filled with jasmine flowers", label: "Entryway Styling" },
      { src: SHOWCASE_IMAGES.lotusCatchall, alt: "Lotus Flower Marble Urli dry vanity view", label: "Dry Detail" },
      { src: SHOWCASE_IMAGES.carvedBowlAlt, alt: "Hand-chiseled petal rim detail", label: "Petal Craft" }
    ],
    regularPriceInr: 5400,
    salePriceInr: 4200,
    isBestSeller: true,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Wedding & Trousseau",
    badgeText: "Sale",
    dimensions: "28 cm Diameter × 10 cm Height",
    weight: "3.4 kg",
    leadTime: "Dispatches in 48 hours",
    origin: "Makrana Marble · Udaipur Sculptors",
    variants: [
      { id: "v-urli-10-honed", label: "10\" Classic · Honed", size: "10 inch", finish: "Honed", priceInr: 4200, compareAtInr: 5400 },
      { id: "v-urli-12-polished", label: "12\" Foyer · Polished", size: "12 inch", finish: "Polished", priceInr: 4950, compareAtInr: 6200 },
      { id: "v-urli-14-fluted", label: "14\" Grand Urli · Fluted", size: "14 inch", finish: "Fluted", priceInr: 6400, compareAtInr: 7900 }
    ],
    careNotes: [
      "Safe for continuous water fill with fresh flowers and floating tea-lights.",
      "Change water every 2 days and dry with cotton cloth to keep stone luminous.",
      "Ships double-walled inside custom molded foam cavity."
    ]
  },
  {
    id: "bm-decorative-tray",
    slug: "handcrafted-marble-tray",
    name: "Handcrafted Marble Tray",
    categorySlug: "marble-decorative-trays",
    categoryLabel: "Marble Decorative Trays",
    subtitle: "Round Makrana platter with solid brushed brass side handles",
    description:
      "Balanced on felt-lined concealed pads to protect timber coffee tables, our signature round marble tray pairs natural calcite veining with solid champagne brass handles.",
    stoneColor: "White Makrana",
    finish: "Polished",
    primaryImage: SHOWCASE_IMAGES.tray,
    secondaryImage: SHOWCASE_IMAGES.hero,
    gallery: [
      { src: SHOWCASE_IMAGES.tray, alt: "Handcrafted Marble Tray with brass handles", label: "Overhead Angle" },
      { src: SHOWCASE_IMAGES.hero, alt: "Handcrafted Marble Tray in sunlit lounge", label: "Coffee Table View" },
      { src: SHOWCASE_IMAGES.gift, alt: "Handcrafted Marble Tray inside gift packaging", label: "Gift Box" }
    ],
    regularPriceInr: 4200,
    salePriceInr: 3150,
    isBestSeller: true,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Corporate Gifting",
    badgeText: "Sale",
    dimensions: "30 cm Diameter × 2.2 cm Rim",
    weight: "2.6 kg",
    leadTime: "Dispatches in 48 hours",
    origin: "Makrana Marble · Solid Brass Hardware",
    variants: [
      { id: "v-tray-12-polished", label: "12\" Round · Polished", size: "12 inch", finish: "Polished", priceInr: 3150, compareAtInr: 4200 },
      { id: "v-tray-14-honed", label: "14\" Hosting · Honed", size: "14 inch", finish: "Honed", priceInr: 3950, compareAtInr: 4950 }
    ],
    careNotes: [
      "Brass handles develop a warm antique patina; wipe dry after washing.",
      "Use for espresso service, fragrance bottles, or curated tabletop candles."
    ]
  },
  {
    id: "bm-bathroom-set",
    slug: "marble-bathroom-set",
    name: "4-Piece Marble Bathroom Set",
    categorySlug: "marble-bathroom-sets",
    categoryLabel: "Marble Bathroom Sets",
    subtitle: "Dispenser, tumbler, oval tray & fluted soap dish in solid stone",
    description:
      "Elevate everyday bath rituals with a four-piece suite carved from matching mineral lot blocks so every vein Harmonizes across your vanity.",
    stoneColor: "White Makrana",
    finish: "Polished",
    primaryImage: SHOWCASE_IMAGES.bath,
    secondaryImage: SHOWCASE_IMAGES.basin,
    gallery: [
      { src: SHOWCASE_IMAGES.bath, alt: "4-Piece Marble Bathroom Set on travertine counter", label: "Complete Suite" },
      { src: SHOWCASE_IMAGES.basin, alt: "Matched marble bathroom interior styling", label: "Spa Styling" }
    ],
    regularPriceInr: 7800,
    salePriceInr: 6200,
    isBestSeller: true,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Wedding & Trousseau",
    badgeText: "Sale",
    dimensions: "Tray 26×13 cm · Dispenser 320 ml · Tumbler 10 cm",
    weight: "3.1 kg",
    leadTime: "Dispatches in 3 days",
    origin: "Makrana Quarry · Rust-Proof Champagne Pump",
    variants: [
      { id: "v-bath-4pc-polished", label: "4-Piece Suite · Polished", size: "4 Pieces", finish: "Polished", priceInr: 6200, compareAtInr: 7800 },
      { id: "v-bath-4pc-honed", label: "4-Piece Suite · Honed Matte", size: "4 Pieces", finish: "Honed", priceInr: 6500, compareAtInr: 8100 }
    ],
    careNotes: [
      "Stainless-core champagne brass pump resists moisture tarnishing.",
      "Rinse dispenser collar occasionally with warm water."
    ]
  },
  {
    id: "bm-green-onyx-urli",
    slug: "green-onyx-brass-urli",
    name: "Green Onyx & Brass Rim Urli",
    categorySlug: "mandir-urli-decor",
    categoryLabel: "Mandir & Urli Decor",
    subtitle: "Translucent forest green onyx vessel with hand-beveled rim",
    description:
      "Cut from vibrant Aravali emerald-onyx veined with warm amber silica, designed for festive entryways, dining credenzas, and boutique hospitality lobbies.",
    stoneColor: "Green Onyx",
    finish: "Fluted",
    primaryImage: SHOWCASE_IMAGES.tray,
    secondaryImage: SHOWCASE_IMAGES.urli,
    gallery: [
      { src: SHOWCASE_IMAGES.tray, alt: "Green Onyx accents and marble tabletop tray", label: "Stone Tones" },
      { src: SHOWCASE_IMAGES.urli, alt: "Hand-carved marble urli styling reference", label: "Sanctuary View" }
    ],
    regularPriceInr: 6400,
    salePriceInr: 4950,
    isBestSeller: true,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Festive & Housewarming",
    badgeText: "Sale",
    dimensions: "25 cm Diameter × 8.5 cm Height",
    weight: "2.9 kg",
    leadTime: "Dispatches in 3–5 days",
    origin: "Aravali Green Onyx Belt · Rajasthan",
    variants: [
      { id: "v-onyx-urli-fluted", label: "10\" Urli · Fluted", size: "10 inch", finish: "Fluted", priceInr: 4950, compareAtInr: 6400 },
      { id: "v-onyx-urli-polished", label: "12\" Urli · Polished", size: "12 inch", finish: "Polished", priceInr: 6150, compareAtInr: 7600 }
    ],
    careNotes: [
      "Natural onyx transluces gently near afternoon sunlight or warm LED spotlights.",
      "Clean gently using mild soap water and a soft chamois."
    ]
  },
  {
    id: "bm-marquina-basin",
    slug: "black-marquina-pedestal-wash-basin",
    name: "Nero Marquina Carved Wash Basin",
    categorySlug: "marble-wash-basins",
    categoryLabel: "Marble Wash Basins",
    subtitle: "Dramatic charcoal-black marble basin laced with crisp white calcite veins",
    description:
      "Turned from dense deep-charcoal stone veined with crisp lightning striations, delivering sculptural contrast inside sunlit pale cream powder rooms.",
    stoneColor: "Black Marquina",
    finish: "Polished",
    primaryImage: SHOWCASE_IMAGES.basin,
    secondaryImage: SHOWCASE_IMAGES.atelier,
    gallery: [
      { src: SHOWCASE_IMAGES.basin, alt: "Carved Marble Wash Basin silhouette", label: "Profile View" },
      { src: SHOWCASE_IMAGES.atelier, alt: "Master stone polishing detail", label: "Surface Polish" }
    ],
    regularPriceInr: 29500,
    salePriceInr: 24800,
    isBestSeller: true,
    isOnSale: true,
    badgeText: "Sale",
    dimensions: "44 cm Diameter × 15 cm Height",
    weight: "15.8 kg",
    leadTime: "10–12 business days · Wooden Crate Dispatch",
    origin: "Imported Nero Marquina Block · Finished in Udaipur",
    variants: [
      { id: "v-marq-17-polished", label: "17\" Oval · Polished", size: "17 inch", finish: "Polished", priceInr: 24800, compareAtInr: 29500 },
      { id: "v-marq-17-honed", label: "17\" Oval · Honed", size: "17 inch", finish: "Honed", priceInr: 26200, compareAtInr: 30900 }
    ],
    careNotes: [
      "Wipe standing water with a dry towel after heavy soap use to preserve mirror clarity.",
      "Pre-sealed against hard-water spotting."
    ]
  },
  {
    id: "bm-pink-bowl",
    slug: "udaipur-pink-marble-bowl",
    name: "Rose Onyx & Pink Marble Bowl",
    categorySlug: "handcrafted-marble-bowls",
    categoryLabel: "Handcrafted Marble Bowls",
    subtitle: "Blush Udaipur pink stone carved with an organic cloud rim",
    description:
      "Carved from Rajasthan's celebrated rose-tinted calcite marble, prized by interior stylists for bringing soft organic warmth to travertine and oak consoles.",
    stoneColor: "Pink Marble",
    finish: "Honed",
    primaryImage: SHOWCASE_IMAGES.carvedBowlAlt,
    secondaryImage: SHOWCASE_IMAGES.bowl,
    gallery: [
      { src: SHOWCASE_IMAGES.carvedBowlAlt, alt: "Sculpted soft petal bowl", label: "Form View" },
      { src: SHOWCASE_IMAGES.bowl, alt: "Handcrafted Marble Bowl angle", label: "Rim Profile" }
    ],
    regularPriceInr: 3400,
    salePriceInr: 2650,
    isBestSeller: true,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Wedding & Trousseau",
    badgeText: "Sale",
    dimensions: "20 cm Diameter × 6.5 cm Height",
    weight: "1.7 kg",
    leadTime: "Dispatches in 48 hours",
    origin: "Banswara & Udaipur Rose Marble",
    variants: [
      { id: "v-pink-8-honed", label: "8\" Bowl · Honed", size: "8 inch", finish: "Honed", priceInr: 2650, compareAtInr: 3400 },
      { id: "v-pink-10-polished", label: "10\" Bowl · Polished", size: "10 inch", finish: "Polished", priceInr: 3450, compareAtInr: 4250 }
    ],
    careNotes: [
      "Natural rose variations make every single piece genuinely one-of-a-kind.",
      "Clean with neutral soap and warm water."
    ]
  },
  {
    id: "bm-ribbon-bowl",
    slug: "makrana-ribbed-fruit-bowl",
    name: "Makrana Ribbed Fruit Pedestal",
    categorySlug: "handcrafted-marble-bowls",
    categoryLabel: "Handcrafted Marble Bowls",
    subtitle: "Elevated footed marble bowl with deep hand-milled flutes",
    description:
      "Raised on a sculptural turned pedestal foot, this architectural fruit and botanical centerpiece commands any formal dining room.",
    stoneColor: "White Makrana",
    finish: "Fluted",
    primaryImage: SHOWCASE_IMAGES.bowl,
    secondaryImage: SHOWCASE_IMAGES.hero,
    gallery: [
      { src: SHOWCASE_IMAGES.bowl, alt: "Makrana Ribbed Fruit Pedestal", label: "Front Profile" },
      { src: SHOWCASE_IMAGES.hero, alt: "Pedestal bowl styled on console", label: "Room View" }
    ],
    regularPriceInr: 4900,
    salePriceInr: 3950,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Festive & Housewarming",
    badgeText: "Sale",
    dimensions: "25 cm Diameter × 12.5 cm Height",
    weight: "2.8 kg",
    leadTime: "Dispatches in 3 days",
    origin: "Makrana Quarry · Udaipur",
    variants: [
      { id: "v-rib-10-fluted", label: "10\" Footed · Fluted", size: "10 inch", finish: "Fluted", priceInr: 3950, compareAtInr: 4900 }
    ],
    careNotes: ["Ideal for fresh orchard fruit, dry florals, or standalone sculptural styling."]
  },
  {
    id: "bm-marquina-bowl",
    slug: "nero-marquina-ribbed-bowl",
    name: "Nero Marquina Centerpiece Bowl",
    categorySlug: "handcrafted-marble-bowls",
    categoryLabel: "Handcrafted Marble Bowls",
    subtitle: "Architectural black veined bowl with satin micro-fluted wall",
    description:
      "Deep charcoal calcite veined with crystalline ivory streaks creates crisp architectural contrast on neutral linen or limestone tables.",
    stoneColor: "Black Marquina",
    finish: "Honed",
    primaryImage: SHOWCASE_IMAGES.lotusCatchall,
    secondaryImage: SHOWCASE_IMAGES.bowl,
    gallery: [
      { src: SHOWCASE_IMAGES.lotusCatchall, alt: "Sculpted marble centerpiece catchall", label: "Detail" },
      { src: SHOWCASE_IMAGES.bowl, alt: "Fluted profile study", label: "Side Profile" }
    ],
    regularPriceInr: 5200,
    salePriceInr: 4450,
    isOnSale: true,
    badgeText: "Sale",
    dimensions: "23 cm Diameter × 8 cm Height",
    weight: "2.4 kg",
    leadTime: "Dispatches in 3–4 days",
    origin: "Nero Marquina · Udaipur",
    variants: [
      { id: "v-marq-bowl-honed", label: "9\" Bowl · Honed", size: "9 inch", finish: "Honed", priceInr: 4450, compareAtInr: 5200 }
    ],
    careNotes: ["Buff lightly with dry cotton cloth to keep honed mineral sheen."]
  },
  {
    id: "bm-cylindrical-basin",
    slug: "fluted-makrana-counter-basin",
    name: "Fluted Makrana Counter Basin",
    categorySlug: "marble-wash-basins",
    categoryLabel: "Marble Wash Basins",
    subtitle: "Clean drum silhouette with continuous precision-fluted collar",
    description:
      "Engineered for modern apartment powder rooms and boutique resorts, combining fine vertical stone fluting with an ultra-smooth interior basin.",
    stoneColor: "White Makrana",
    finish: "Fluted",
    primaryImage: SHOWCASE_IMAGES.basin,
    secondaryImage: SHOWCASE_IMAGES.bath,
    gallery: [
      { src: SHOWCASE_IMAGES.basin, alt: "Fluted Makrana Counter Basin", label: "Basin View" },
      { src: SHOWCASE_IMAGES.bath, alt: "Paired stone bath details", label: "Finish Study" }
    ],
    regularPriceInr: 26800,
    salePriceInr: 21900,
    isOnSale: true,
    badgeText: "Sale",
    dimensions: "40 cm Diameter × 14 cm Height",
    weight: "13.2 kg",
    leadTime: "7–10 business days",
    origin: "Makrana White Marble",
    variants: [
      { id: "v-cyl-16-fluted", label: "16\" Drum · Fluted", size: "16 inch", finish: "Fluted", priceInr: 21900, compareAtInr: 26800 }
    ],
    careNotes: ["Factory waterproof-sealed; wipe dry after soap contact."]
  },
  {
    id: "bm-green-onyx-basin",
    slug: "green-onyx-carved-wash-basin",
    name: "Emerald Onyx Hand-Carved Basin",
    categorySlug: "marble-wash-basins",
    categoryLabel: "Marble Wash Basins",
    subtitle: "Luminous green onyx basin that glows when backlit on vanities",
    description:
      "Hand-hollowed from semi-translucent emerald green onyx with golden ochre veins — a jewel-box centerpiece for architectural powder baths.",
    stoneColor: "Green Onyx",
    finish: "Polished",
    primaryImage: SHOWCASE_IMAGES.basin,
    secondaryImage: SHOWCASE_IMAGES.atelier,
    gallery: [
      { src: SHOWCASE_IMAGES.basin, alt: "Carved wash basin silhouette", label: "Vanity View" },
      { src: SHOWCASE_IMAGES.atelier, alt: "Hand-polishing onyx stone", label: "Craft Study" }
    ],
    regularPriceInr: 32000,
    salePriceInr: 26400,
    isOnSale: true,
    badgeText: "Limited",
    dimensions: "42 cm Diameter × 14 cm Height",
    weight: "14.1 kg",
    leadTime: "10–14 business days",
    origin: "Curated Exotic Onyx",
    variants: [
      { id: "v-onyx-basin-polished", label: "16.5\" Basin · Polished", size: "16.5 inch", finish: "Polished", priceInr: 26400, compareAtInr: 32000 }
    ],
    careNotes: ["Optional under-counter warm LED strip illuminates the onyx translucency."]
  },
  // Gifts Shop items (covering Under 1,500, Under 3,000, Under 5,000, Luxury Hampers Under 8,000)
  {
    id: "bm-gift-coasters",
    slug: "fluted-marble-coaster-set",
    name: "Fluted Makrana Coasters (Set of 4)",
    categorySlug: "wedding-trousseau-gifts",
    categoryLabel: "Wedding & Trousseau Gifts",
    subtitle: "Cork-backed scalloped coasters in custom champagne gift box",
    description:
      "A timeless wedding favor and corporate welcome gift: four solid Makrana white marble coasters finished with bevelled rims and optional monogram brass inlay.",
    stoneColor: "White Makrana",
    finish: "Honed",
    primaryImage: SHOWCASE_IMAGES.gift,
    secondaryImage: SHOWCASE_IMAGES.tray,
    gallery: [
      { src: SHOWCASE_IMAGES.gift, alt: "Gift boxed marble coaster suite", label: "Gift Box" },
      { src: SHOWCASE_IMAGES.tray, alt: "Tabletop styling", label: "Styled View" }
    ],
    regularPriceInr: 1650,
    salePriceInr: 1250,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Corporate Gifting",
    badgeText: "Under ₹1,500",
    dimensions: "10 cm × 10 cm × 1.2 cm (Set of 4)",
    weight: "0.85 kg",
    leadTime: "Ready for bulk monogramming in 5 days",
    origin: "Makrana Marble · Udaipur",
    variants: [
      { id: "v-coaster-4-honed", label: "Set of 4 · Honed", size: "4 Pieces", finish: "Honed", priceInr: 1250, compareAtInr: 1650 },
      { id: "v-coaster-6-polished", label: "Set of 6 · Polished", size: "6 Pieces", finish: "Polished", priceInr: 1750, compareAtInr: 2200 }
    ],
    careNotes: ["Includes velvet-lined rigid keepsake box on 10+ bulk gift orders."]
  },
  {
    id: "bm-gift-diyas",
    slug: "carved-lotus-marble-diya-pair",
    name: "Carved Lotus Marble Diya Pair",
    categorySlug: "wedding-trousseau-gifts",
    categoryLabel: "Wedding & Trousseau Gifts",
    subtitle: "Hand-carved floral oil/tea-light diyas in satin Makrana stone",
    description:
      "Shaped like unfolding lotus buds from solid white marble, finished with removable brass wicks and presented in champagne keepsake packaging.",
    stoneColor: "White Makrana",
    finish: "Honed",
    primaryImage: SHOWCASE_IMAGES.urli,
    secondaryImage: SHOWCASE_IMAGES.gift,
    gallery: [
      { src: SHOWCASE_IMAGES.urli, alt: "Lotus marble illumination styling", label: "Lotus Form" },
      { src: SHOWCASE_IMAGES.gift, alt: "Presented inside ivory rigid gift box", label: "Gift Box" }
    ],
    regularPriceInr: 1490,
    salePriceInr: 1150,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Wedding & Trousseau",
    badgeText: "Under ₹1,500",
    dimensions: "9.5 cm Diameter × 4.5 cm (Pair)",
    weight: "0.7 kg",
    leadTime: "Dispatches in 48 hours",
    origin: "Makrana White Marble",
    variants: [
      { id: "v-diya-pair-honed", label: "Gift Pair · Honed", size: "Pair", finish: "Honed", priceInr: 1150, compareAtInr: 1490 }
    ],
    careNotes: ["Heat-safe solid marble; fits standard tea-lights or pure ghee batti."]
  },
  {
    id: "bm-gift-catchall",
    slug: "alabaster-mini-jewellery-catchall",
    name: "Alabaster Lotus Jewellery Dish",
    categorySlug: "marble-decorative-trays",
    categoryLabel: "Marble Decorative Trays",
    subtitle: "Delicate carved dressing-table tray for rings, watches & keepsakes",
    description:
      "A graceful bedside and vanity heirloom carved with twelve tapered petals — beloved for bridesmaid favors and boutique hotel suites.",
    stoneColor: "White Makrana",
    finish: "Honed",
    primaryImage: SHOWCASE_IMAGES.lotusCatchall,
    secondaryImage: SHOWCASE_IMAGES.gift,
    gallery: [
      { src: SHOWCASE_IMAGES.lotusCatchall, alt: "Alabaster Lotus Jewellery Dish with gold bangle", label: "Vanity Detail" },
      { src: SHOWCASE_IMAGES.gift, alt: "Gift presentation", label: "Gift Packaging" }
    ],
    regularPriceInr: 1850,
    salePriceInr: 1450,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Wedding & Trousseau",
    badgeText: "Under ₹1,500",
    dimensions: "15 cm Diameter × 2.8 cm Height",
    weight: "0.68 kg",
    leadTime: "Dispatches in 48 hours",
    origin: "Makrana Marble · Udaipur",
    variants: [
      { id: "v-dish-6-honed", label: "6\" Dish · Honed", size: "6 inch", finish: "Honed", priceInr: 1450, compareAtInr: 1850 },
      { id: "v-dish-8-polished", label: "8\" Catchall · Polished", size: "8 inch", finish: "Polished", priceInr: 2150, compareAtInr: 2650 }
    ],
    careNotes: ["Non-scratch smooth honed surface protects delicate gold & pearl pieces."]
  },
  {
    id: "bm-gift-hamper",
    slug: "royal-trousseau-urli-gift-hamper",
    name: "Royal Trousseau Bowl & Diya Hamper",
    categorySlug: "wedding-trousseau-gifts",
    categoryLabel: "Wedding & Trousseau Gifts",
    subtitle: "Velvet-lined rigid trunk with fluted marble bowl, 2 lotus diyas & brass card",
    description:
      "Our flagship luxury wedding & corporate gift box under ₹8,000: a hand-fluted Makrana marble bowl paired with carved lotus diyas inside custom pearl-ivory velvet packaging.",
    stoneColor: "White Makrana",
    finish: "Fluted",
    primaryImage: SHOWCASE_IMAGES.gift,
    secondaryImage: SHOWCASE_IMAGES.bowl,
    gallery: [
      { src: SHOWCASE_IMAGES.gift, alt: "Royal Trousseau Bowl & Diya Hamper open box", label: "Open Trunk" },
      { src: SHOWCASE_IMAGES.bowl, alt: "Inside fluted white marble bowl", label: "Bowl Detail" },
      { src: SHOWCASE_IMAGES.urli, alt: "Festive tabletop styling", label: "Styled View" }
    ],
    regularPriceInr: 8900,
    salePriceInr: 7400,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Wedding & Trousseau",
    badgeText: "Luxury Hamper",
    dimensions: "Box 34 × 28 × 14 cm (Complete 3-Piece Marble Suite)",
    weight: "3.2 kg",
    leadTime: "Ships in 3–5 days · Monogram option available",
    origin: "Makrana Marble · Custom Rigid Velvet Box",
    variants: [
      { id: "v-hamper-std", label: "3-Piece Velvet Box · Fluted", size: "Complete Hamper", finish: "Fluted", priceInr: 7400, compareAtInr: 8900 },
      { id: "v-hamper-mono", label: "With Gold Monogram · Polished", size: "Custom Monogram", finish: "Polished", priceInr: 7950, compareAtInr: 9500 }
    ],
    careNotes: [
      "Custom foil-stamped couple initials or corporate emblem on box lid (MOQ 10+).",
      "Breakage-free foam molded inserts engineered for pan-India gifting dispatch."
    ]
  },
  {
    id: "bm-slab-statuario",
    slug: "statuario-bookmatch-architectural-slab",
    name: "Statuario Bookmatch Architectural Lot",
    categorySlug: "architectural-marble-slabs",
    categoryLabel: "Architectural Marble Slabs",
    subtitle: "18mm/20mm Italian & Makrana Albeta gallery slabs selected via live video",
    description:
      "Full-height matched marble slabs curated directly at our Udaipur yard for villa foyers, kitchen islands, and backlit temple walls — priced per sq. ft. or bespoke cut.",
    stoneColor: "White Makrana",
    finish: "Polished",
    primaryImage: SHOWCASE_IMAGES.hero,
    secondaryImage: SHOWCASE_IMAGES.atelier,
    gallery: [
      { src: SHOWCASE_IMAGES.hero, alt: "Architectural marble in sunlit living room", label: "Architectural View" },
      { src: SHOWCASE_IMAGES.atelier, alt: "Raw marble block inspection in Udaipur", label: "Quarry Selection" }
    ],
    regularPriceInr: 4200,
    salePriceInr: 3650,
    isOnSale: false,
    badgeText: "Per Sq. Ft.",
    dimensions: "Custom Cut Slabs · 18 mm / 20 mm / 30 mm Thickness",
    weight: "48 kg / sq. m.",
    leadTime: "Live Video Lot Selection within 2 hours",
    origin: "Carrara & Makrana Gallery Lots",
    variants: [
      { id: "v-slab-18-pol", label: "18mm Bookmatch · Polished", size: "18 mm / sq. ft.", finish: "Polished", priceInr: 3650, compareAtInr: 4200 },
      { id: "v-slab-20-hon", label: "20mm Island · Honed", size: "20 mm / sq. ft.", finish: "Honed", priceInr: 4100, compareAtInr: 4600 }
    ],
    careNotes: [
      "Book a live WhatsApp video walkthrough of current Udaipur yard lots before booking.",
      "Pan-India heavy wooden frame crate logistics."
    ]
  }
];

export type CustomerReview = {
  id: string;
  customerName: string;
  city: string;
  productPurchased: string;
  rating: number;
  verifiedLabel: string;
  quote: string;
  image: string;
};

export const VERIFIED_CUSTOMER_REVIEWS: CustomerReview[] = [
  {
    id: "rev-1",
    customerName: "Ananya & Rohan Mehra",
    city: "Juhu, Mumbai",
    productPurchased: "Scallop Marble Wash Basin",
    rating: 5,
    verifiedLabel: "Verified Home Buyer",
    quote: "Our powder room completely transformed. The basin arrived in a solid wooden crate with double foam — spotless, zero chipping, and looks straight out of Architectural Digest.",
    image: SHOWCASE_IMAGES.basin
  },
  {
    id: "rev-2",
    customerName: "Priyanka Singhania",
    city: "Jor Bagh, New Delhi",
    productPurchased: "Lotus Flower Marble Urli",
    rating: 5,
    verifiedLabel: "Verified Mandir Setup",
    quote: "The carving around every petal on the lotus urli is extraordinary. We placed it in our foyer mandir alcove with morning mogra and it catches the sunlight beautifully.",
    image: SHOWCASE_IMAGES.urli
  },
  {
    id: "rev-3",
    customerName: "Ar. Devika Kulkarni",
    city: "Koregaon Park, Pune",
    productPurchased: "Fluted White Marble Bowl & Tray",
    rating: 5,
    verifiedLabel: "Interior Architect",
    quote: "I source all signature stone accessories for my residential clients from Citrine Marbles. Real heavy Makrana stone — never resin, always museum-grade honing.",
    image: SHOWCASE_IMAGES.hero
  },
  {
    id: "rev-4",
    customerName: "Kabir & Rhea Kapoor",
    city: "Udaipur & Jaipur",
    productPurchased: "80x Royal Trousseau Gift Hampers",
    rating: 5,
    verifiedLabel: "Wedding Trousseau Order",
    quote: "Ordered 80 velvet-boxed marble gift sets with our monogram crest for our Udaipur wedding. Every single guest kept the box — delivered early with zero breakage.",
    image: SHOWCASE_IMAGES.gift
  }
];

export const INSTAGRAM_GALLERY_ITEMS = [
  { id: "ig-1", image: SHOWCASE_IMAGES.hero, caption: "Sunlit Makrana living room styling · Mumbai residence" },
  { id: "ig-2", image: SHOWCASE_IMAGES.bowl, caption: "Hand-fluted single-block bowls fresh from our Udaipur lathe" },
  { id: "ig-3", image: SHOWCASE_IMAGES.urli, caption: "Morning mogra in the 12-petal Lotus Marble Urli" },
  { id: "ig-4", image: SHOWCASE_IMAGES.basin, caption: "Powder room perfection: Scalloped Makrana vessel basin" },
  { id: "ig-5", image: SHOWCASE_IMAGES.tray, caption: "Solid brass hardware meets translucent green onyx & marble" },
  { id: "ig-6", image: SHOWCASE_IMAGES.gift, caption: "Custom champagne velvet gifting trunks for destination weddings" }
];

export function matchGiftBudget(product: BoutiqueProduct, budget: GiftBudgetTier | "all"): boolean {
  if (budget === "all") return true;
  if (budget === "under-1500") return product.salePriceInr <= 1500;
  if (budget === "under-3000") return product.salePriceInr <= 3000;
  if (budget === "under-5000") return product.salePriceInr <= 5000;
  if (budget === "luxury-hampers") return product.salePriceInr > 4000 && product.salePriceInr <= 8000;
  return true;
}

export function mapBackendProductToBoutique(product: ProductSummary): BoutiqueProduct {
  const haystack = `${product.name} ${product.categorySlug} ${product.material}`.toLowerCase();
  let primaryImage: string = product.coverImage || SHOWCASE_IMAGES.bowl;
  let secondaryImage: string = SHOWCASE_IMAGES.carvedBowlAlt;
  let categorySlug: BoutiqueCollectionSlug = "handcrafted-marble-bowls";
  let finish: FinishFilter = "Honed";
  let stoneColor: StoneColorFilter = "White Makrana";

  if (/basin|sink/.test(haystack)) {
    categorySlug = "marble-wash-basins";
    primaryImage = product.coverImage || SHOWCASE_IMAGES.basin;
    secondaryImage = SHOWCASE_IMAGES.bath;
  } else if (/bath|soap|tumbler/.test(haystack)) {
    categorySlug = "marble-bathroom-sets";
    primaryImage = product.coverImage || SHOWCASE_IMAGES.bath;
    secondaryImage = SHOWCASE_IMAGES.basin;
  } else if (/tray|platter|plate|catchall/.test(haystack)) {
    categorySlug = "marble-decorative-trays";
    primaryImage = product.coverImage || SHOWCASE_IMAGES.tray;
    secondaryImage = SHOWCASE_IMAGES.lotusCatchall;
  } else if (/urli|diya|conch|candle|pooja|mandir/.test(haystack)) {
    categorySlug = "mandir-urli-decor";
    primaryImage = product.coverImage || SHOWCASE_IMAGES.urli;
    secondaryImage = SHOWCASE_IMAGES.lotusCatchall;
  }

  if (/fluted|ribbed|scallop|frill/.test(haystack)) finish = "Fluted";
  else if (/polish|mirror/.test(haystack)) finish = "Polished";

  if (/black|marquina|nero/.test(haystack)) stoneColor = "Black Marquina";
  else if (/green|onyx|emerald/.test(haystack)) stoneColor = "Green Onyx";
  else if (/pink|rose/.test(haystack)) stoneColor = "Pink Marble";

  const baseInr = Math.max(1250, Math.round((product.priceCents / 100) * 32));
  const compareInr = product.compareAtPriceCents
    ? Math.max(baseInr + 500, Math.round((product.compareAtPriceCents / 100) * 32))
    : Math.round(baseInr * 1.24);

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    categorySlug,
    categoryLabel: product.categoryName || "Citrine Marbles Collection",
    subtitle: product.summary || "Handcrafted Rajasthan marble centerpiece",
    description: product.description || product.summary,
    stoneColor,
    finish,
    primaryImage,
    secondaryImage,
    gallery: [
      { src: primaryImage, alt: product.coverAlt || product.name, label: "Primary" },
      { src: secondaryImage, alt: `${product.name} alternate view`, label: "Detail" },
      { src: SHOWCASE_IMAGES.atelier, alt: "Udaipur hand-carving process", label: "Craftsmanship" }
    ],
    regularPriceInr: compareInr,
    salePriceInr: baseInr,
    isBestSeller: product.featured,
    isOnSale: true,
    isGiftEligible: true,
    giftTag: "Festive & Housewarming",
    badgeText: "Sale",
    dimensions: product.dimensions || "Hand-carved solid stone",
    weight: product.weightGrams ? `${(product.weightGrams / 1000).toFixed(2)} kg` : "1.8 kg",
    leadTime: product.leadTimeDays ? `${product.leadTimeDays} days crafted to order` : "Dispatches in 3–5 days",
    origin: "Udaipur & Makrana, Rajasthan",
    variants: [
      { id: `${product.id}-std`, label: `Standard · ${finish}`, size: "Standard", finish, priceInr: baseInr, compareAtInr: compareInr }
    ],
    careNotes: [
      "Clean with soft damp microfiber cloth and neutral soap.",
      "Packed inside high-density foam with 100% breakage-free guarantee."
    ]
  };
}

export function buildConciergeWhatsappLink(settings: StoreSettings, text: string): string {
  return (
    buildWhatsAppHref(settings, text) ||
    `https://wa.me/919829000000?text=${encodeURIComponent(text)}`
  );
}
