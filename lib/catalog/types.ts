export type Park = {
  id: string;
  slug: string;
  name: string;
  states: string[];
  region: string;
  blurb: string;
  intro: string | null;
  heroPhoto: string | null;
  launched: boolean;
  dealCount: number;
};

export type TownPark = { slug: string; name: string; entrance: string | null; milesToEntrance: number | null };

export type Town = {
  id: string;
  slug: string;
  name: string;
  state: string;
  intro: string | null;
  heroPhoto: string | null;
  launched: boolean;
  parks: TownPark[];
  dealCount: number;
};

export type Category = { id: string; slug: string; name: string; description: string | null; sortOrder: number };

export type DealPhoto = { key: string; alt: string; credit: string; license: string | null; sourceUrl: string | null };

export type DealSummary = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  merchantName: string;
  townSlugs: string[];
  townNames: string[];
  parkSlugs: string[];
  categorySlug: string;
  categoryName: string;
  photo: DealPhoto;
  /** cheapest option still for sale (or cheapest overall when all are sold out) */
  fromPriceCents: number;
  fromRegularCents: number;
  isSample: boolean;
  soldOut: boolean;
  schedulingRequired: boolean;
};

export type DealOption = {
  id: string;
  label: string;
  regularCents: number;
  dealCents: number;
  /** null when the business set no cap */
  remaining: number | null;
  soldOut: boolean;
};

export type Availability = "available" | "sold_out" | "paused" | "ended" | "upcoming";

export type DealLocation = {
  label: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  phone: string | null;
};

export type DealDetail = DealSummary & {
  description: string;
  included: string[];
  notIncluded: string[];
  goodFor: string | null;
  duration: string | null;
  practicalInfo: string | null;
  restrictions: string[];
  cancellationPolicy: string | null;
  redemptionInstructions: string | null;
  schedulingInstructions: string | null;
  saleStartsAt: Date;
  saleEndsAt: Date;
  validFrom: string;
  validUntil: string;
  blackoutDates: string | null;
  maxPerOrder: number;
  maxPerCustomer: number | null;
  availability: Availability;
  options: DealOption[];
  images: DealPhoto[];
  merchant: { slug: string; name: string; description: string | null; phone: string | null; website: string | null };
  locations: DealLocation[];
  parks: { slug: string; name: string }[];
  towns: { slug: string; name: string; state: string }[];
  updatedAt: Date;
};

export type DealSort = "relevance" | "price-asc" | "price-desc";

export type DealFilter = { park?: string; town?: string; category?: string; q?: string; sort: DealSort };
