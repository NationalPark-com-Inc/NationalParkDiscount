"use server";
import { safeNext } from "@/lib/auth/current";
import { supabaseConfigured, supabaseServer } from "@/lib/auth/supabase";
import { SITE_URL } from "@/lib/seo";

export type SignInState = { status: "idle" | "sent" | "error"; message?: string };

export async function sendSignInLink(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { status: "error", message: "Enter a valid email address." };
  if (!supabaseConfigured()) return { status: "error", message: "Sign-in isn't switched on for this site yet." };
  const next = safeNext(String(form.get("next") ?? ""));
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${SITE_URL}/auth/callback/?next=${encodeURIComponent(next)}`, shouldCreateUser: true },
  });
  if (error) return { status: "error", message: "We couldn't send the link. Try again in a minute." };
  return { status: "sent" };
}
