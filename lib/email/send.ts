import "server-only";
import { getSql } from "@/lib/db";
import { resendTransport, sendPending } from "@/lib/notify";

/** Send whatever is queued, if email is configured. Called after a change commits; failures stay queued. */
export async function flushEmails(): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return; // dev and preview: emails wait in the notification table
  const from = process.env.EMAIL_FROM ?? "NationalParkDiscounts.com <hello@nationalparkdiscounts.com>";
  try {
    await sendPending(getSql(), resendTransport(key, from));
  } catch (e) {
    console.error("email send failed", e);
  }
}
