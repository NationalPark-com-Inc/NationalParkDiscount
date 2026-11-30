import { NextResponse } from "next/server";
import { CATEGORIES, TOWNS } from "@/lib/data";
import { serverDb } from "@/lib/db";
import { siteUrl } from "@/lib/stripe";

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const FEATURED = ["", "1 week", "2 weeks", "1 month"];

type Submission = {
  business: string;
  town: string;
  category: string;
  website?: string;
  badge: string;
  title: string;
  maxDiscount?: string;
  blackout?: string;
  terms?: string;
  validFrom?: string;
  validTo?: string;
  featured?: string;
  contactName: string;
  phone?: string;
  email: string;
  agree: boolean;
};

function problems(s: Partial<Submission>): string[] {
  const out: string[] = [];
  if (!s.business?.trim()) out.push("business name");
  if (!TOWNS.some((t) => t.id === s.town)) out.push("town");
  if (!CATEGORIES.includes(s.category as (typeof CATEGORIES)[number])) out.push("category");
  if (!s.badge?.trim()) out.push("short badge");
  if (!s.title?.trim()) out.push("offer headline");
  if (!s.contactName?.trim()) out.push("your name");
  if (!s.email || !EMAIL_RE.test(s.email)) out.push("a valid email");
  if (!s.agree) out.push("the owner checkbox");
  if (s.featured && !FEATURED.includes(s.featured)) out.push("placement");
  return out;
}

// Receive a business's deal. It is stored as pending, the owner confirms
// their email, and someone reviews the deal before it goes live.
export async function POST(req: Request) {
  const s = (await req.json().catch(() => ({}))) as Partial<Submission>;
  const missing = problems(s);
  if (missing.length) return NextResponse.json({ error: `Fill in: ${missing.join(", ")}.` }, { status: 400 });

  const db = serverDb();
  if (!db) return NextResponse.json({ ok: true, demo: true });

  const { error } = await db.from("deal_submissions").insert({
    business_name: s.business!.trim(),
    town_id: s.town,
    category: s.category,
    website: s.website || null,
    badge: s.badge!.trim(),
    title: s.title!.trim(),
    max_discount: s.maxDiscount || null,
    blackout: s.blackout || null,
    terms: s.terms || null,
    valid_from: s.validFrom || null,
    valid_to: s.validTo || null,
    featured_plan: s.featured || null,
    contact_name: s.contactName!.trim(),
    phone: s.phone || null,
    email: s.email!.trim().toLowerCase(),
  });
  if (error) return NextResponse.json({ error: "We couldn't save your deal. Try again in a moment." }, { status: 500 });

  // Supabase sends the confirmation link; clicking it confirms the email.
  await db.auth.signInWithOtp({
    email: s.email!.trim(),
    options: { emailRedirectTo: `${siteUrl()}/business?confirmed=1` },
  });
  return NextResponse.json({ ok: true });
}
