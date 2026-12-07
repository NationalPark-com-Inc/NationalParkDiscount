"use server";
import { getSql } from "@/lib/db";
import { flushEmails } from "@/lib/email/send";
import { applyAsMerchant } from "@/lib/merchants/apply";

export type ApplyState = { status: "idle" | "done" | "error"; errors?: Record<string, string>; values?: Record<string, string | string[]> };

export async function submitApplication(_prev: ApplyState, form: FormData): Promise<ApplyState> {
  const str = (k: string) => String(form.get(k) ?? "");
  const input = {
    businessName: str("businessName"), contactName: str("contactName"), email: str("email"), phone: str("phone"),
    website: str("website"), town: str("town"), categories: form.getAll("categories").map(String),
    description: str("description"), address1: str("address1"), city: str("city"), state: str("state"),
    postal: str("postal"), guidedInPark: form.get("guidedInPark") === "yes", cuaNumber: str("cuaNumber"),
    agree: form.get("agree") === "yes",
  };
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",");
  const r = await applyAsMerchant(getSql(), input, str("key"), admins);
  if (!r.ok) {
    const values: Record<string, string | string[]> = {};
    for (const [k, v] of Object.entries(input)) values[k] = Array.isArray(v) ? v : String(v);
    return { status: "error", errors: r.errors, values };
  }
  await flushEmails();
  return { status: "done" };
}
