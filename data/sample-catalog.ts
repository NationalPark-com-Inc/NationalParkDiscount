// Launch places, categories and SAMPLE deals. Every business and offer below is invented:
// names, prices and addresses are placeholders, phone numbers use the 555-01xx range reserved
// for fiction, and everything is flagged is_sample so the site labels it and refuses to sell it.
// Photos are public-domain NPS images from data/photos.json; real deals use the business's own.

export type TownSeed = {
  slug: string;
  name: string;
  state: string;
  intro: string;
  heroPhoto: string;
  parks: { park: string; entrance: string; miles: number }[];
};

export type CategorySeed = { slug: string; name: string; description: string };

export type SampleMerchant = {
  slug: string;
  name: string;
  description: string;
  phone: string;
  town: string;
  address: { line1: string; city: string; state: string; postal: string };
};

export type SampleOption = { label: string; regular: number; deal: number; cap?: number; sold?: number };

export type SampleDeal = {
  slug: string;
  merchant: string;
  category: string;
  towns: string[];
  parks: string[];
  title: string;
  summary: string;
  description: string;
  included: string[];
  notIncluded: string[];
  goodFor?: string;
  duration?: string;
  practicalInfo?: string;
  restrictions: string[];
  cancellation: string;
  redemption: string;
  scheduling?: string;
  blackout?: string;
  maxPerOrder?: number;
  status?: "active" | "paused" | "expired";
  /** SQL expressions; default: on sale from a week ago until the end of the 2027 season */
  saleStarts?: string;
  saleEnds?: string;
  validFrom?: string;
  validUntil?: string;
  featured?: number;
  photo: string;
  photoAlt?: string;
  options: SampleOption[];
};

export const LAUNCH_PARKS: Record<string, string> = {
  yellowstone:
    "Old Faithful, the Grand Prismatic Spring and the bison herds of the Lamar Valley sit inside the park, but most of what you'll book happens in the five gateway towns around it: rafting out of Gardiner, trail rides in Cody, a big dinner in West Yellowstone after a long day of geysers.",
  "grand-teton":
    "The Tetons rise straight out of Jackson Hole with no foothills in the way. Jackson is the base for float trips on the Snake River, scenic tours along the park road and paddling on the lakes at the foot of the range.",
};

export const TOWNS: TownSeed[] = [
  {
    slug: "west-yellowstone-mt", name: "West Yellowstone", state: "MT", heroPhoto: "yellowstone",
    intro: "The busiest gate into Yellowstone, 14 miles from Madison Junction and an easy drive to Old Faithful and the geyser basins. Plenty of places to eat and rent gear within a few walkable blocks.",
    parks: [{ park: "yellowstone", entrance: "West Entrance", miles: 0.5 }],
  },
  {
    slug: "gardiner-mt", name: "Gardiner", state: "MT", heroPhoto: "yellowstone-bison",
    intro: "Home of the Roosevelt Arch and the only entrance open to cars all year. The Yellowstone River runs through town, and the Lamar Valley's wildlife is a morning drive away.",
    parks: [{ park: "yellowstone", entrance: "North Entrance", miles: 0.5 }],
  },
  {
    slug: "cody-wy", name: "Cody", state: "WY", heroPhoto: "home-teton-trail",
    intro: "Buffalo Bill's town, 53 miles east of the park through the Wapiti Valley. Trail rides, summer rodeo nights and western history fill the evenings after a day in the park.",
    parks: [{ park: "yellowstone", entrance: "East Entrance", miles: 53 }],
  },
  {
    slug: "jackson-wy", name: "Jackson", state: "WY", heroPhoto: "grand-teton",
    intro: "The town at the south end of Jackson Hole, minutes from Grand Teton and an hour from Yellowstone's South Entrance. Float trips, lake paddling and a long list of places to eat.",
    parks: [
      { park: "grand-teton", entrance: "Moose Entrance", miles: 12 },
      { park: "yellowstone", entrance: "South Entrance", miles: 57 },
    ],
  },
  {
    slug: "red-lodge-mt", name: "Red Lodge", state: "MT", heroPhoto: "grand-teton",
    intro: "A mining town turned mountain town at the start of the Beartooth Highway, the high road over the plateau into Yellowstone's Northeast Entrance.",
    parks: [{ park: "yellowstone", entrance: "Northeast Entrance (via Beartooth Highway)", miles: 69 }],
  },
];

export const CATEGORIES: CategorySeed[] = [
  { slug: "things-to-do", name: "Things to Do & Adventures", description: "Trail rides, rafting, ziplines and other ways to get out there." },
  { slug: "tours-experiences", name: "Tours & Experiences", description: "Guided wildlife viewing, photography, fishing and sightseeing." },
  { slug: "dining-drinks", name: "Dining & Drinks", description: "Prepaid credit at restaurants, cafés and bakeries." },
  { slug: "attractions-entertainment", name: "Attractions & Entertainment", description: "Museums, rodeos and evening shows." },
  { slug: "shopping", name: "Shopping", description: "Outfitters, gear and local shops." },
  { slug: "rentals-camping", name: "Rentals, Camping & RVing", description: "Bikes, kayaks, boards and camping gear." },
];

const SALE_STARTS = "now() - interval '7 days'";
const SALE_ENDS = "'2027-09-30 23:59:59-06'";
const VALID_FROM = "'2027-05-15'";
const VALID_UNTIL = "'2027-10-15'";
export const DEFAULTS = { SALE_STARTS, SALE_ENDS, VALID_FROM, VALID_UNTIL };

export const MERCHANTS: SampleMerchant[] = [
  { slug: "red-canyon-trail-rides", name: "Red Canyon Trail Rides", town: "cody-wy", phone: "(307) 555-0101",
    description: "A family stable west of Cody running guided rides into the foothills of the Absaroka Range.",
    address: { line1: "100 Example Ranch Rd", city: "Cody", state: "WY", postal: "82414" } },
  { slug: "shoshone-valley-rodeo-nights", name: "Shoshone Valley Rodeo Nights", town: "cody-wy", phone: "(307) 555-0102",
    description: "Summer evening rodeo with bronc riding, barrel racing and a kids' calf scramble.",
    address: { line1: "200 Example Arena Way", city: "Cody", state: "WY", postal: "82414" } },
  { slug: "lamar-valley-wildlife-guides", name: "Lamar Valley Wildlife Guides", town: "gardiner-mt", phone: "(406) 555-0103",
    description: "Small-group wildlife tours with spotting scopes, leaving Gardiner before dawn.",
    address: { line1: "300 Example Park St", city: "Gardiner", state: "MT", postal: "59030" } },
  { slug: "north-gate-paddle-co", name: "North Gate Paddle Co.", town: "gardiner-mt", phone: "(406) 555-0104",
    description: "Whitewater and scenic floats on the Yellowstone River, plus guided fly fishing.",
    address: { line1: "400 Example River Rd", city: "Gardiner", state: "MT", postal: "59030" } },
  { slug: "hebgen-grill", name: "Hebgen Grill", town: "west-yellowstone-mt", phone: "(406) 555-0105",
    description: "Steaks, trout and bison burgers a block from the West Entrance.",
    address: { line1: "500 Example Canyon St", city: "West Yellowstone", state: "MT", postal: "59758" } },
  { slug: "madison-photo-tours", name: "Madison Photo Tours", town: "west-yellowstone-mt", phone: "(406) 555-0106",
    description: "Sunrise and golden-hour photography tours to the geyser basins, with bikes for rent in summer.",
    address: { line1: "600 Example Madison Ave", city: "West Yellowstone", state: "MT", postal: "59758" } },
  { slug: "string-lake-outfitters", name: "String Lake Outfitters", town: "jackson-wy", phone: "(307) 555-0107",
    description: "Kayak, canoe and paddleboard rentals with racks, plus scenic tours of Grand Teton.",
    address: { line1: "700 Example Broadway", city: "Jackson", state: "WY", postal: "83001" } },
  { slug: "moose-flats-bakery", name: "Moose Flats Bakery", town: "jackson-wy", phone: "(307) 555-0108",
    description: "Morning pastries, coffee and packed lunches for the trail.",
    address: { line1: "800 Example Cache St", city: "Jackson", state: "WY", postal: "83001" } },
  { slug: "beartooth-mercantile", name: "Beartooth Mercantile", town: "red-lodge-mt", phone: "(406) 555-0109",
    description: "Outdoor clothing, maps and camping gear on Red Lodge's main street, and a small mining history museum upstairs.",
    address: { line1: "900 Example Broadway Ave", city: "Red Lodge", state: "MT", postal: "59068" } },
];

const STANDARD_RESTRICTIONS = [
  "Valid for the option purchased only.",
  "Not valid with other offers.",
  "No cash back. Any unused promotional value is lost after the valid-until date; the amount you paid is honored under our refund policy.",
];

export const DEALS: SampleDeal[] = [
  {
    slug: "guided-horseback-riding-cody", merchant: "red-canyon-trail-rides", category: "things-to-do",
    towns: ["cody-wy"], parks: ["yellowstone"], featured: 1, photo: "home-teton-trail",
    title: "Guided Horseback Riding Adventures in Cody, Wyoming",
    summary: "Ride into the Absaroka foothills with a wrangler, from a one-hour sampler to a half-day trip.",
    description: "Saddle up at a working stable a few miles west of Cody. Wranglers match every rider to a horse, give a short lesson in the corral, then lead the group up through sagebrush and pine with views back toward the Shoshone River. Longer rides climb higher and stop for a break at an overlook.",
    included: ["Guided trail ride for one rider", "Horse, saddle and helmet", "Short riding lesson before you set out", "Bottled water"],
    notIncluded: ["Gratuity for the wrangler", "Lunch on the half-day ride (bring your own)"],
    goodFor: "Riders 8 and up, including first-timers. Weight limit 240 lb.",
    duration: "1 hour, 2 hours or about 4 hours",
    practicalInfo: "Wear long pants and closed-toe shoes with a heel. Arrive 20 minutes before your ride time.",
    restrictions: ["Riders under 18 must be with a parent or guardian.", ...STANDARD_RESTRICTIONS],
    cancellation: "Reschedule with the stable at least 24 hours ahead. Rides cancelled for weather are rescheduled at no charge.",
    redemption: "Show your voucher at check-in, on your phone or printed. Staff scan the QR code or enter the code.",
    scheduling: "Call the stable to book a ride time before you arrive and give them your voucher code. Rides fill up in July and August, so book early.",
    maxPerOrder: 6,
    options: [
      { label: "1-hour ride", regular: 8500, deal: 6500 },
      { label: "2-hour ride", regular: 12000, deal: 8900 },
      { label: "Half-day adventure", regular: 20000, deal: 14000 },
    ],
  },
  {
    slug: "lamar-valley-wildlife-safari", merchant: "lamar-valley-wildlife-guides", category: "tours-experiences",
    towns: ["gardiner-mt"], parks: ["yellowstone"], featured: 2, photo: "yellowstone-bison",
    title: "Dawn Wildlife Safari in Yellowstone's Lamar Valley",
    summary: "Look for wolves, bison, elk and bears through a guide's spotting scope in the hours wildlife is most active.",
    description: "Leave Gardiner before sunrise in a small van with a naturalist guide who knows where the packs and herds have been moving. Stops are made wherever the wildlife is, with high-powered spotting scopes for everyone. The full day continues to the Slough Creek and Tower areas with a picnic lunch.",
    included: ["Naturalist guide", "Transportation from Gardiner", "Spotting scopes and binoculars", "Coffee and snacks", "Picnic lunch (full day only)"],
    notIncluded: ["Yellowstone entrance fee (bring your park pass or buy at the gate)", "Gratuity"],
    goodFor: "Ages 6 and up. Mostly roadside viewing with short walks.",
    duration: "Half day about 5 hours; full day about 9 hours",
    restrictions: ["Wildlife sightings vary and aren't guaranteed.", ...STANDARD_RESTRICTIONS],
    cancellation: "Reschedule at least 48 hours ahead.",
    redemption: "Show your voucher to your guide at pickup.",
    scheduling: "Book your tour date by phone with your voucher code. Tours run daily June through September.",
    options: [
      { label: "Half-day safari", regular: 17900, deal: 13900 },
      { label: "Full-day safari with lunch", regular: 28900, deal: 22900 },
    ],
  },
  {
    slug: "yellowstone-river-whitewater-float", merchant: "north-gate-paddle-co", category: "things-to-do",
    towns: ["gardiner-mt"], parks: ["yellowstone"], featured: 4, photo: "yellowstone",
    title: "Whitewater Float on the Yellowstone River from Gardiner",
    summary: "Class II–III rapids through Yankee Jim Canyon, or a mellower two-hour family float.",
    description: "Trips launch a few minutes from town. Guides cover paddling and safety on shore, then run the river through open ranch country and the rock walls of Yankee Jim Canyon on the longer trip.",
    included: ["Guided raft trip", "Life jacket, paddle and splash gear", "Shuttle back to the boathouse"],
    notIncluded: ["Wetsuit rental in cold weather", "Gratuity"],
    goodFor: "Ages 6 and up on the 2-hour float; 12 and up on the half day.",
    duration: "2 hours or about 4 hours",
    restrictions: STANDARD_RESTRICTIONS,
    cancellation: "Reschedule at least 24 hours ahead. Trips cancelled for river conditions are rescheduled or refunded.",
    redemption: "Show your voucher at the boathouse check-in desk.",
    scheduling: "Reserve your launch time with the outfitter and quote your voucher code.",
    options: [
      { label: "2-hour family float", regular: 6500, deal: 4900, cap: 40, sold: 40 },
      { label: "Half-day whitewater", regular: 11000, deal: 8500 },
    ],
  },
  {
    slug: "hebgen-grill-dining-credit", merchant: "hebgen-grill", category: "dining-drinks",
    towns: ["west-yellowstone-mt"], parks: ["yellowstone"], featured: 3, photo: "yellowstone",
    title: "Dinner Credit at Hebgen Grill in West Yellowstone",
    summary: "$100 of food and drink for $80, or $50 for $40, a block from the West Entrance.",
    description: "A big-plate western grill for the end of a geyser day: trout, steaks, bison burgers and local beer. Your voucher works like cash for food and drink at the table.",
    included: ["Credit toward food and drink for the amount shown"],
    notIncluded: ["Tax and gratuity (paid at the table)"],
    goodFor: "Dinner for two to four.",
    restrictions: ["One voucher per table per visit.", "Dine-in only.", ...STANDARD_RESTRICTIONS],
    cancellation: "Unused vouchers can be refunded within 14 days of purchase.",
    redemption: "Show your voucher to your server before you order.",
    options: [
      { label: "$100 credit", regular: 10000, deal: 8000 },
      { label: "$50 credit", regular: 5000, deal: 4000 },
    ],
  },
  {
    slug: "geyser-basin-sunrise-photo-tour", merchant: "madison-photo-tours", category: "tours-experiences",
    towns: ["west-yellowstone-mt"], parks: ["yellowstone"], photo: "yellowstone",
    title: "Sunrise Photography Tour of the Geyser Basins",
    summary: "Be on the boardwalks at first light with a pro photographer, before the crowds arrive.",
    description: "Small groups of six leave West Yellowstone in the dark to reach Midway and Lower Geyser Basins for sunrise. Your guide helps with settings and composition for steam, color and light, whether you shoot on a phone or a camera.",
    included: ["Photography guide", "Transportation from West Yellowstone", "Tripod loan if you need one", "Breakfast burrito"],
    notIncluded: ["Yellowstone entrance fee", "Gratuity"],
    goodFor: "Any level of photographer, ages 12 and up.",
    duration: "About 4 hours",
    restrictions: STANDARD_RESTRICTIONS,
    cancellation: "Reschedule at least 48 hours ahead.",
    redemption: "Show your voucher to your guide at pickup.",
    scheduling: "Book your date with Madison Photo Tours using your voucher code.",
    options: [{ label: "Sunrise tour, one person", regular: 15000, deal: 11900 }],
  },
  {
    slug: "string-lake-kayak-rental", merchant: "string-lake-outfitters", category: "rentals-camping",
    towns: ["jackson-wy"], parks: ["grand-teton"], featured: 5, photo: "grand-teton",
    title: "Kayak or Paddleboard Rental in Jackson for Grand Teton's Lakes",
    summary: "Take a boat to String Lake or Jenny Lake with racks, paddles and life jackets included.",
    description: "Pick up a single or tandem kayak, or a paddleboard, in Jackson. Staff load it onto your car with rack pads and straps and point you to the best put-ins for calm morning water.",
    included: ["Kayak or paddleboard", "Paddle and life jacket", "Roof rack pads and straps"],
    notIncluded: ["Grand Teton boat permit (buy at a visitor center)", "Damage beyond normal wear"],
    goodFor: "Anyone comfortable on flat water.",
    duration: "Half day (4 hours) or full day",
    practicalInfo: "Boats must be inspected for invasive species before launching in the park.",
    restrictions: ["Valid driver's license required at pickup.", ...STANDARD_RESTRICTIONS],
    cancellation: "Refundable until 48 hours before your pickup date.",
    redemption: "Show your voucher at the rental counter.",
    options: [
      { label: "Half-day rental", regular: 6000, deal: 4500 },
      { label: "Full-day rental", regular: 9000, deal: 6800 },
    ],
  },
  {
    slug: "grand-teton-scenic-tour", merchant: "string-lake-outfitters", category: "tours-experiences",
    towns: ["jackson-wy"], parks: ["grand-teton"], photo: "home-teton-trail",
    title: "Grand Teton Scenic Loop Tour from Jackson",
    summary: "A guided half-day loop through the park with stops at Mormon Row, Schwabacher Landing and Jenny Lake.",
    description: "A naturalist guide drives the park road and tells the story of the range, the homesteaders and the wildlife along the way, with time to walk at every stop.",
    included: ["Guide and transportation", "Binoculars", "Snacks and water"],
    notIncluded: ["Grand Teton entrance fee", "Gratuity"],
    goodFor: "All ages.",
    duration: "About 5 hours",
    restrictions: STANDARD_RESTRICTIONS,
    cancellation: "Reschedule at least 24 hours ahead.",
    redemption: "Show your voucher to your guide at pickup.",
    scheduling: "Call to choose a morning or afternoon departure and give your voucher code.",
    options: [{ label: "Scenic tour, one person", regular: 13500, deal: 10500 }],
  },
  {
    slug: "moose-flats-bakery-credit", merchant: "moose-flats-bakery", category: "dining-drinks",
    towns: ["jackson-wy"], parks: ["grand-teton"], photo: "grand-teton",
    title: "Coffee, Pastries and Trail Lunches at Moose Flats Bakery",
    summary: "$25 of bakery credit for $20 — breakfast before the park and lunch for the trail.",
    description: "Croissants, cinnamon rolls and breakfast sandwiches in the morning, and packed trail lunches you can order the night before.",
    included: ["$25 credit toward anything on the menu"],
    notIncluded: ["Gratuity"],
    restrictions: ["Can be used over more than one visit until the credit runs out.", ...STANDARD_RESTRICTIONS],
    cancellation: "Unused vouchers can be refunded within 14 days of purchase.",
    redemption: "Show your voucher at the counter when you order.",
    options: [{ label: "$25 credit", regular: 2500, deal: 2000 }],
  },
  {
    slug: "cody-summer-rodeo-tickets", merchant: "shoshone-valley-rodeo-nights", category: "attractions-entertainment",
    towns: ["cody-wy"], parks: ["yellowstone"], featured: 6, photo: "ranger-program",
    title: "Summer Rodeo Night Tickets in Cody",
    summary: "General admission to an evening of bronc riding, barrel racing and roping.",
    description: "Rodeo runs every summer evening at 8 pm. Grandstand seats are general admission, and kids can join the calf scramble at intermission.",
    included: ["General admission grandstand tickets for the option chosen"],
    notIncluded: ["Concessions", "Reserved seating"],
    goodFor: "All ages; under 6 free.",
    duration: "About 2 hours",
    restrictions: STANDARD_RESTRICTIONS,
    cancellation: "Tickets are good for any performance during the valid dates.",
    redemption: "Show your voucher at the ticket window for wristbands.",
    options: [
      { label: "Adult ticket", regular: 3000, deal: 2400 },
      { label: "Family 4-pack", regular: 10000, deal: 7900 },
    ],
  },
  {
    slug: "beartooth-mercantile-gear-credit", merchant: "beartooth-mercantile", category: "shopping",
    towns: ["red-lodge-mt"], parks: ["yellowstone"], photo: "grand-teton",
    title: "Outdoor Gear Credit at Beartooth Mercantile in Red Lodge",
    summary: "$50 to spend for $40 on layers, maps and camping gear before the Beartooth Highway.",
    description: "Stock up for the high road into Yellowstone: warm layers for the 10,947-foot pass, bear spray, maps and camp kitchen gear.",
    included: ["$50 store credit"],
    notIncluded: ["Sales tax", "Bear spray rentals"],
    restrictions: ["Not valid on gift cards.", ...STANDARD_RESTRICTIONS],
    cancellation: "Unused vouchers can be refunded within 14 days of purchase.",
    redemption: "Show your voucher at the register.",
    options: [{ label: "$50 credit", regular: 5000, deal: 4000 }],
  },
  {
    slug: "red-lodge-mining-history-museum", merchant: "beartooth-mercantile", category: "attractions-entertainment",
    towns: ["red-lodge-mt"], parks: ["yellowstone"], photo: "ranger-program",
    title: "Admission to the Red Lodge Mining History Museum",
    summary: "Two admissions to a small museum of the coal camps that built Red Lodge.",
    description: "Photographs, tools and the stories of the immigrant miners who worked the coal seams under Red Lodge until the 1940s.",
    included: ["Admission for two adults"],
    notIncluded: ["Guided tour"],
    restrictions: STANDARD_RESTRICTIONS,
    cancellation: "Unused vouchers can be refunded within 14 days of purchase.",
    redemption: "Show your voucher at the front desk.",
    options: [{ label: "Admission for two", regular: 4000, deal: 3000, cap: 25, sold: 25 }],
  },
  {
    slug: "west-yellowstone-bike-rental", merchant: "madison-photo-tours", category: "rentals-camping",
    towns: ["west-yellowstone-mt"], parks: ["yellowstone"], photo: "yellowstone", status: "paused",
    title: "Full-Day Bike Rental in West Yellowstone",
    summary: "Hybrid or e-bike for the Rendezvous trails or the spring road-biking season in the park.",
    description: "Comfortable hybrids and e-bikes with helmet and lock.",
    included: ["Bike, helmet and lock for one day"],
    notIncluded: ["Damage beyond normal wear"],
    restrictions: STANDARD_RESTRICTIONS,
    cancellation: "Refundable until 24 hours before pickup.",
    redemption: "Show your voucher at the rental counter.",
    options: [{ label: "Full-day hybrid", regular: 5500, deal: 4200 }],
  },
  {
    slug: "gardiner-fly-fishing-half-day", merchant: "north-gate-paddle-co", category: "tours-experiences",
    towns: ["gardiner-mt"], parks: ["yellowstone"], photo: "yellowstone-bison", status: "expired",
    saleStarts: "'2026-04-01 00:00:00-06'", saleEnds: "'2026-11-01 00:00:00-06'",
    validFrom: "'2026-05-15'", validUntil: "'2026-10-31'",
    title: "Half-Day Guided Fly Fishing near Gardiner",
    summary: "Wade the Yellowstone River with a guide, gear included.",
    description: "A half day on the water with rods, waders and flies provided.",
    included: ["Fishing guide", "Rod, reel, waders and flies"],
    notIncluded: ["Montana fishing license", "Gratuity"],
    restrictions: STANDARD_RESTRICTIONS,
    cancellation: "Reschedule at least 48 hours ahead.",
    redemption: "Show your voucher to your guide.",
    scheduling: "Book your date with the outfitter.",
    options: [{ label: "Half day, one angler", regular: 32500, deal: 26000 }],
  },
];
