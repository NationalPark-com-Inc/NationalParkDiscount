"use server";
import { revalidatePath } from "next/cache";
import { approveDeal, approveRevision, rejectDeal, rejectRevision } from "@/lib/admin/deals";
import { requireActor } from "@/lib/auth/current";
import { getSql } from "@/lib/db";
import { flushEmails } from "@/lib/email/send";

type State = { error?: string; ok?: string };

export async function dealDecision(_prev: State, form: FormData): Promise<State> {
  const id = String(form.get("id"));
  const decision = String(form.get("decision"));
  const reason = String(form.get("reason") ?? "");
  const actor = await requireActor("/admin/");
  try {
    if (decision === "approve") await approveDeal(getSql(), actor, id);
    else if (decision === "reject") await rejectDeal(getSql(), actor, id, reason);
    else return { error: "Unknown action." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong." };
  }
  await flushEmails();
  revalidatePath("/admin/");
  return { ok: decision === "approve" ? "Approved. The deal is on sale." : "Sent back to the business." };
}

export async function revisionDecision(_prev: State, form: FormData): Promise<State> {
  const id = String(form.get("id"));
  const decision = String(form.get("decision"));
  const actor = await requireActor("/admin/");
  try {
    if (decision === "approve") await approveRevision(getSql(), actor, id);
    else if (decision === "reject") await rejectRevision(getSql(), actor, id, String(form.get("reason") ?? ""));
    else return { error: "Unknown action." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong." };
  }
  revalidatePath("/admin/");
  return { ok: decision === "approve" ? "Change applied to the live deal." : "Change rejected." };
}
