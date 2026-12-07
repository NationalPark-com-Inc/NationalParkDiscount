import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfigured, supabaseServer } from "@/lib/auth/supabase";

export async function POST(req: NextRequest) {
  if (supabaseConfigured()) await (await supabaseServer()).auth.signOut();
  return NextResponse.redirect(new URL("/", req.nextUrl.origin), 303);
}
