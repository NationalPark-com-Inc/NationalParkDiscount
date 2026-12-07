import "server-only";
import { redirect } from "next/navigation";
import { getSql } from "@/lib/db";
import { loadActor, type Actor } from "./access";
import { supabaseConfigured, supabaseServer } from "./supabase";

/** The signed-in person, verified with Supabase Auth, with their roles from our database. */
export async function getActor(): Promise<Actor | null> {
  if (!supabaseConfigured()) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) return null;
  return loadActor(getSql(), data.user.id, data.user.email.toLowerCase());
}

export async function requireActor(next: string): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect(`/sign-in/?next=${encodeURIComponent(next)}`);
  return actor;
}

/** Only same-site paths are allowed as a post-sign-in destination. */
export function safeNext(next: string | null | undefined, fallback = "/business/"): string {
  return next && /^\/(?!\/)[\w\-/.?=&%]*$/.test(next) ? next : fallback;
}
