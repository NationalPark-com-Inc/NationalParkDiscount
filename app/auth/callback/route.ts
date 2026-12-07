import { NextResponse, type NextRequest } from "next/server";
import { onSignIn } from "@/lib/auth/access";
import { safeNext } from "@/lib/auth/current";
import { supabaseConfigured, supabaseServer } from "@/lib/auth/supabase";
import { getSql } from "@/lib/db";

// Supabase's magic link lands here with a one-time code.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const fail = NextResponse.redirect(new URL("/sign-in/?error=link", req.nextUrl.origin), 303);
  if (!code || !supabaseConfigured()) return fail;
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user?.email) return fail;
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",");
  await onSignIn(getSql(), { id: data.user.id, email: data.user.email }, admins);
  return NextResponse.redirect(new URL(next, req.nextUrl.origin), 303);
}
