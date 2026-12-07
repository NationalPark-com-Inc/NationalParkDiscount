export type ApplicationInput = {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  website: string;
  town: string;
  categories: string[];
  description: string;
  address1: string;
  city: string;
  state: string;
  postal: string;
  guidedInPark: boolean;
  cuaNumber: string;
  agree: boolean;
};

export type Application = Omit<ApplicationInput, "website" | "cuaNumber"> & { website: string | null; cuaNumber: string | null };

type Result = { ok: true; value: Application } | { ok: false; errors: Record<string, string> };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateApplication(i: ApplicationInput, known: { towns: string[]; categories: string[] }): Result {
  const e: Record<string, string> = {};
  const t = (s: string) => (s ?? "").trim();
  const businessName = t(i.businessName);
  const contactName = t(i.contactName);
  const email = t(i.email).toLowerCase();
  const phone = t(i.phone);
  const description = t(i.description);
  const state = t(i.state).toUpperCase();
  const postal = t(i.postal);
  let website: string | null = t(i.website) || null;

  if (!businessName || businessName.length > 120) e.businessName = "Enter your business name.";
  if (!contactName) e.contactName = "Enter a contact name.";
  if (!EMAIL.test(email) || email.length > 254) e.email = "Enter a valid email address.";
  if (phone.replace(/\D/g, "").length < 10) e.phone = "Enter a phone number with area code.";
  if (website) {
    if (!/^https?:\/\//i.test(website)) website = `https://${website}`;
    try { new URL(website); } catch { e.website = "Enter a valid website address, or leave it blank."; }
  }
  if (!known.towns.includes(i.town)) e.town = "Choose the town you operate from.";
  const categories = [...new Set(i.categories ?? [])];
  if (!categories.length || categories.some((c) => !known.categories.includes(c))) e.categories = "Choose at least one category.";
  if (description.length < 20 || description.length > 1000) e.description = "Describe your business in 20 to 1,000 characters.";
  if (!t(i.address1)) e.address1 = "Enter your street address.";
  if (!t(i.city)) e.city = "Enter your city.";
  if (!/^[A-Z]{2}$/.test(state)) e.state = "Use the two-letter state code, like WY.";
  if (!/^\d{5}(-\d{4})?$/.test(postal)) e.postal = "Enter a 5-digit ZIP code.";
  if (i.guidedInPark && !t(i.cuaNumber)) e.cuaNumber = "Enter your National Park Service authorization number.";
  if (!i.agree) e.agree = "Please agree to the merchant terms to apply.";

  if (Object.keys(e).length) return { ok: false, errors: e };
  return {
    ok: true,
    value: {
      businessName, contactName, email, phone, website, town: i.town, categories, description,
      address1: t(i.address1), city: t(i.city), state, postal, guidedInPark: Boolean(i.guidedInPark),
      cuaNumber: i.guidedInPark ? t(i.cuaNumber) : null, agree: true,
    },
  };
}
