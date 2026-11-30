// Sample data for the first version. Every business here is invented and
// labeled "Sample" on the site. Replace with Supabase queries once the
// database is connected (see lib/db.ts and supabase/migrations).

export type TownId =
  | "west-yellowstone"
  | "gardiner"
  | "jackson"
  | "red-lodge"
  | "cody"
  | "cooke-city"
  | "island-park";

export type Town = {
  id: TownId;
  name: string;
  state: "MT" | "WY" | "ID";
  entrance: string;
  milesToEntrance: string;
  elevation: string;
  highway: string;
  season: string;
  intro: string;
  live: boolean;
};

export const CATEGORIES = [
  "Lodging",
  "Dining",
  "Gear & Rentals",
  "Tours & Guides",
  "Shops",
  "Fuel & Services",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Deal = {
  id: string;
  town: TownId;
  category: Category;
  business: string;
  badge: string;
  title: string;
  terms: string;
  maxDiscount?: string;
  blackout?: string;
  featured: boolean;
  sample: boolean;
};

// Distances and elevations are approximate.
export const TOWNS: Town[] = [
  {
    id: "west-yellowstone",
    name: "West Yellowstone",
    state: "MT",
    entrance: "West Entrance",
    milesToEntrance: "At the gate",
    elevation: "6,667 ft",
    highway: "US-20 / US-191",
    season: "Year-round town; the west entrance road usually opens to cars in mid-April",
    intro:
      "The busiest gate into the park, on the road to Old Faithful. Visitors here are shopping for a room, a meal and a rental before they drive in.",
    live: true,
  },
  {
    id: "gardiner",
    name: "Gardiner",
    state: "MT",
    entrance: "North Entrance",
    milesToEntrance: "At the gate",
    elevation: "5,314 ft",
    highway: "US-89",
    season: "The only entrance open to cars all year",
    intro:
      "Home of the Roosevelt Arch and the year-round route to Mammoth Hot Springs and the Lamar Valley. Rafting, fishing and winter wildlife tours draw visitors in every season.",
    live: true,
  },
  {
    id: "jackson",
    name: "Jackson Hole",
    state: "WY",
    entrance: "South Entrance",
    milesToEntrance: "≈ 57 mi",
    elevation: "6,237 ft",
    highway: "US-89 / US-191",
    season: "Drive through Grand Teton to the south gate, usually open mid-May to early November",
    intro:
      "Gateway to two parks at once. Visitors pass through Grand Teton on the way north, so tours, gear and lodging deals cover both.",
    live: true,
  },
  {
    id: "red-lodge",
    name: "Red Lodge",
    state: "MT",
    entrance: "Northeast Entrance",
    milesToEntrance: "≈ 69 mi",
    elevation: "5,568 ft",
    highway: "US-212 Beartooth Hwy",
    season: "Beartooth Highway usually open late May to mid-October",
    intro:
      "The start of the Beartooth Highway over the pass to the park's northeast corner.",
    live: false,
  },
  {
    id: "cody",
    name: "Cody",
    state: "WY",
    entrance: "East Entrance",
    milesToEntrance: "≈ 53 mi",
    elevation: "5,016 ft",
    highway: "US-14/16/20",
    season: "East entrance road usually open early May to early November",
    intro:
      "A western town on the road through the Wapiti Valley to Sylvan Pass.",
    live: false,
  },
  {
    id: "cooke-city",
    name: "Cooke City",
    state: "MT",
    entrance: "Northeast Entrance",
    milesToEntrance: "≈ 4 mi",
    elevation: "7,608 ft",
    highway: "US-212",
    season: "Reached by car through the park from Gardiner all year",
    intro:
      "A small mountain town just past the Northeast Entrance, at the end of the Lamar Valley road.",
    live: false,
  },
  {
    id: "island-park",
    name: "Island Park",
    state: "ID",
    entrance: "West Entrance",
    milesToEntrance: "≈ 25 mi",
    elevation: "≈ 6,300 ft",
    highway: "US-20",
    season: "Year-round; a quieter base on the drive to West Yellowstone",
    intro:
      "Cabins, lakes and the Henry's Fork of the Snake River, south of West Yellowstone on US-20.",
    live: false,
  },
];

const d = (
  id: string,
  town: TownId,
  category: Category,
  business: string,
  badge: string,
  title: string,
  terms: string,
  extra: Partial<Deal> = {},
): Deal => ({ id, town, category, business, badge, title, terms, featured: false, sample: true, ...extra });

export const DEALS: Deal[] = [
  d("wy-lodgepole", "west-yellowstone", "Lodging", "Sample Lodgepole Motor Inn", "15% off", "15% off two or more nights", "Book direct and show your coupon at check-in.", { featured: true, maxDiscount: "$150", blackout: "July 1 to 10" }),
  d("wy-geyser-grill", "west-yellowstone", "Dining", "Sample Geyser Grill", "Free dessert", "Free huckleberry dessert with any dinner entrée", "One per table. Dine-in only."),
  d("wy-basin-outfitters", "west-yellowstone", "Gear & Rentals", "Sample Basin Outfitters", "20% off", "20% off bear spray rental and day packs", "Rentals returned by 6 PM the same day."),
  d("wy-firehole-tours", "west-yellowstone", "Tours & Guides", "Sample Firehole Tours", "$10 off", "$10 off each adult seat on a geyser basin tour", "Reserve a day ahead."),
  d("ga-river-rafting", "gardiner", "Tours & Guides", "Sample Yellowstone River Rafting", "10% off", "10% off half-day whitewater trips", "Valid on the 9 AM and 2 PM launches.", { featured: true }),
  d("ga-arch-cafe", "gardiner", "Dining", "Sample Arch Street Café", "Free coffee", "Free drip coffee with any breakfast", "Before 10 AM."),
  d("ga-elk-meadow", "gardiner", "Lodging", "Sample Elk Meadow Cabins", "3rd night 50%", "Third night half price", "Winter season, November to March."),
  d("ja-teton-supply", "jackson", "Gear & Rentals", "Sample Teton Trail Supply", "15% off", "15% off hiking boots and trekking pole rentals", "Two-day minimum on rentals."),
  d("ja-wildlife-safaris", "jackson", "Tours & Guides", "Sample Valley Wildlife Safaris", "$25 off", "$25 off a sunrise wildlife safari for two", "Bring your booking confirmation.", { featured: true }),
  d("ja-snake-river", "jackson", "Lodging", "Sample Snake River Lodge", "Free breakfast", "Free breakfast for two with any stay", "Ask at the front desk.", { blackout: "Major holidays" }),
];

export const PASSES = [
  { id: "3-day", name: "3-Day Pass", days: 3, priceUsd: 15, blurb: "A short trip with full access to every deal." },
  { id: "7-day", name: "7-Day Pass", days: 7, priceUsd: 25, blurb: "A full week of savings for a longer visit." },
] as const;

export type PassId = (typeof PASSES)[number]["id"];

export const LIVE_TOWNS = TOWNS.filter((t) => t.live);
export const townById = (id: string) => TOWNS.find((t) => t.id === id);
export const dealById = (id: string) => DEALS.find((x) => x.id === id);
export const dealsForTown = (id: string) =>
  DEALS.filter((x) => x.town === id).sort((a, b) => Number(b.featured) - Number(a.featured));
export const featuredDeals = () => DEALS.filter((x) => x.featured && townById(x.town)?.live);
