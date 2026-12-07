"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/auth/current";
import { listCategories, listTowns } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";
import { createDraft, pauseDeal, resumeDeal, submitDeal, updateDeal } from "@/lib/deals/drafts";
import { parseDealForm } from "@/lib/deals/form";
import { flushEmails } from "@/lib/email/send";
import { PHOTO_KEYS } from "@/lib/photos";

export type DealFormState = { errors?: Record<string, string>; message?: string };

export async function saveDeal(_prev: DealFormState, form: FormData): Promise<DealFormState> {
  const dealId = String(form.get("dealId") ?? "");
  const merchantId = String(form.get("merchantId") ?? "");
  const actor = await requireActor(dealId ? `/business/deals/${dealId}/` : "/business/deals/new/");
  const sql = getSql();
  const [towns, cats] = await Promise.all([listTowns(sql), listCategories(sql)]);
  const fields: Record<string, string | string[]> = {};
  for (const key of new Set(form.keys())) {
    const all = form.getAll(key).map(String);
    fields[key] = key === "towns" ? all : all[0];
  }
  const parsed = parseDealForm(fields, { towns: towns.map((t) => t.slug), categories: cats.map((c) => c.slug), photos: PHOTO_KEYS });
  if (!parsed.ok) return { errors: parsed.errors, message: "Please fix the highlighted fields." };
  let id = dealId;
  let outcome: "updated" | "revision" | "created";
  try {
    if (dealId) outcome = await updateDeal(sql, actor, dealId, parsed.value);
    else { id = await createDraft(sql, actor, merchantId, parsed.value); outcome = "created"; }
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Couldn't save." };
  }
  revalidatePath("/business/");
  redirect(`/business/deals/${id}/?saved=${outcome}`);
}

export async function dealCommand(_prev: { error?: string; ok?: string }, form: FormData): Promise<{ error?: string; ok?: string }> {
  const id = String(form.get("id"));
  const cmd = String(form.get("decision"));
  const actor = await requireActor(`/business/deals/${id}/`);
  try {
    if (cmd === "submit") await submitDeal(getSql(), actor, id, (process.env.ADMIN_EMAILS ?? "").split(","));
    else if (cmd === "pause") await pauseDeal(getSql(), actor, id);
    else if (cmd === "resume") await resumeDeal(getSql(), actor, id);
    else return { error: "Unknown action." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong." };
  }
  await flushEmails();
  revalidatePath(`/business/deals/${id}/`);
  return { ok: cmd === "submit" ? "Submitted for review. We'll email you when it's approved." : "Saved." };
}
