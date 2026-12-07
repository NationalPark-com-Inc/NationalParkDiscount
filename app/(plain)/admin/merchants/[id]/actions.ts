"use server";
import { revalidatePath } from "next/cache";
import { approveMerchant, rejectMerchant, suspendMerchant } from "@/lib/admin/merchants";
import { requireActor } from "@/lib/auth/current";
import { getSql } from "@/lib/db";
import { flushEmails } from "@/lib/email/send";

export type ActionState = { error?: string; ok?: string };

export async function merchantDecision(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get("id"));
  const decision = String(form.get("decision"));
  const reason = String(form.get("reason") ?? "");
  const actor = await requireActor(`/admin/merchants/${id}/`);
  try {
    if (decision === "approve") await approveMerchant(getSql(), actor, id);
    else if (decision === "reject") await rejectMerchant(getSql(), actor, id, reason);
    else if (decision === "suspend") await suspendMerchant(getSql(), actor, id, reason);
    else return { error: "Unknown action." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong." };
  }
  await flushEmails();
  revalidatePath(`/admin/merchants/${id}/`);
  return { ok: "Saved." };
}
