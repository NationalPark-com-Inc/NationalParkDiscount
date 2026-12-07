// Parse and validate the business deal form. Pure: no database access.

export type OptionInput = { id: string | null; label: string; regularCents: number; dealCents: number; cap: number | null };

export type DealInput = {
  title: string; summary: string; category: string; towns: string[]; description: string;
  included: string[]; notIncluded: string[]; duration: string | null; goodFor: string | null; practicalInfo: string | null;
  restrictions: string[]; cancellation: string; redemption: string; scheduling: boolean; schedulingInstructions: string | null;
  saleStart: string; saleEnd: string; validFrom: string; validUntil: string; blackout: string | null;
  maxPerOrder: number; photo: string; rightsConfirmed: boolean; options: OptionInput[];
};

export const MAX_OPTIONS = 5;

/** "$1,250.5" → 125050 cents. Positive amounts only, at most two decimals, commas only as thousands separators. */
export function parseDollars(s: string): number | null {
  const m = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(s.trim());
  if (!m) return null;
  const cents = Number(m[1].replace(/,/g, "")) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return cents > 0 && Number.isSafeInteger(cents) ? cents : null;
}

function isDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

type Fields = Record<string, string | string[] | undefined>;
type Known = { categories: string[]; towns: string[]; photos: string[] };

export function parseDealForm(f: Fields, known: Known): { ok: true; value: DealInput } | { ok: false; errors: Record<string, string> } {
  const e: Record<string, string> = {};
  const str = (k: string) => (typeof f[k] === "string" ? (f[k] as string).trim() : "");
  const opt = (k: string) => str(k) || null;
  const lines = (k: string) => str(k).split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  const list = (k: string) => (Array.isArray(f[k]) ? (f[k] as string[]) : str(k) ? [str(k)] : []);

  const title = str("title");
  const summary = str("summary");
  const description = str("description");
  if (title.length < 10 || title.length > 120) e.title = "Write a title of 10 to 120 characters.";
  if (summary.length < 20 || summary.length > 200) e.summary = "Write a one-line summary of 20 to 200 characters.";
  if (description.length < 50 || description.length > 4000) e.description = "Describe the deal in 50 to 4,000 characters.";
  const category = str("category");
  if (!known.categories.includes(category)) e.category = "Choose a category.";
  const towns = [...new Set(list("towns"))];
  if (!towns.length || towns.some((t) => !known.towns.includes(t))) e.towns = "Choose at least one town.";
  const included = lines("included");
  if (!included.length) e.included = "List at least one thing that's included.";
  const cancellation = str("cancellation");
  if (!cancellation) e.cancellation = "Explain your cancellation and rescheduling policy.";
  const redemption = str("redemption");
  if (!redemption) e.redemption = "Explain how customers use the voucher.";
  const scheduling = str("scheduling") === "yes";
  const schedulingInstructions = opt("schedulingInstructions");
  if (scheduling && !schedulingInstructions) e.schedulingInstructions = "Tell customers how to book a time.";

  const [saleStart, saleEnd, validFrom, validUntil] = ["saleStart", "saleEnd", "validFrom", "validUntil"].map(str);
  for (const [k, v] of Object.entries({ saleStart, saleEnd, validFrom, validUntil })) if (!isDate(v)) e[k] = "Enter a valid date.";
  if (!e.saleStart && !e.saleEnd && saleEnd < saleStart) e.saleEnd = "Sales must end after they start.";
  if (!e.validFrom && !e.validUntil && validUntil < validFrom) e.validUntil = "Vouchers must stay valid after they start.";
  if (!e.validUntil && !e.saleEnd && validUntil < saleEnd) e.validUntil = "Vouchers must stay valid at least until sales end.";

  const maxPerOrder = Number(str("maxPerOrder"));
  if (!Number.isInteger(maxPerOrder) || maxPerOrder < 1 || maxPerOrder > 20) e.maxPerOrder = "Choose 1 to 20 per order.";
  const photo = str("photo");
  if (!known.photos.includes(photo)) e.photo = "Choose a photo.";
  const rightsConfirmed = str("rightsConfirmed") === "yes";
  if (!rightsConfirmed) e.rightsConfirmed = "Confirm you have the right to use this photo.";

  const options: OptionInput[] = [];
  for (let i = 0; i < MAX_OPTIONS; i++) {
    const label = str(`option_label_${i}`);
    const reg = str(`option_regular_${i}`);
    const dl = str(`option_deal_${i}`);
    const cap = str(`option_cap_${i}`);
    if (!label && !reg && !dl && !cap) continue;
    const regularCents = parseDollars(reg);
    const dealCents = parseDollars(dl);
    if (!label) e[`option_label_${i}`] = "Name this option.";
    if (regularCents == null) e[`option_regular_${i}`] = "Enter the regular price, like 85 or 85.00.";
    if (dealCents == null) e[`option_deal_${i}`] = "Enter the deal price, like 65 or 65.00.";
    else if (regularCents != null && dealCents >= regularCents) e[`option_deal_${i}`] = "The deal price must be below the regular price.";
    let capN: number | null = null;
    if (cap) {
      capN = Number(cap);
      if (!Number.isInteger(capN) || capN < 1) e[`option_cap_${i}`] = "Enter a whole number, or leave it blank for no limit.";
    }
    options.push({ id: opt(`option_id_${i}`), label, regularCents: regularCents ?? 0, dealCents: dealCents ?? 0, cap: capN });
  }
  if (!options.length) e.options = "Add at least one option with a regular and deal price.";

  if (Object.keys(e).length) return { ok: false, errors: e };
  return {
    ok: true,
    value: {
      title, summary, category, towns, description, included, notIncluded: lines("notIncluded"),
      duration: opt("duration"), goodFor: opt("goodFor"), practicalInfo: opt("practicalInfo"), restrictions: lines("restrictions"),
      cancellation, redemption, scheduling, schedulingInstructions: scheduling ? schedulingInstructions : null,
      saleStart, saleEnd, validFrom, validUntil, blackout: opt("blackout"), maxPerOrder, photo, rightsConfirmed, options,
    },
  };
}
