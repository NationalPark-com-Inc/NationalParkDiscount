import type { ConnectProvider, TransfersStatus } from "@/lib/payments/connect";

/** In-memory stand-in for Stripe Connect, recording calls. */
export function fakeConnect() {
  const accounts = new Map<string, TransfersStatus>();
  const calls: string[] = [];
  let n = 0;
  const provider: ConnectProvider = {
    async createRecipient(m) {
      calls.push(`create:${m.email}`);
      await new Promise((r) => setTimeout(r, 20)); // make concurrent starts overlap
      const id = `acct_fake_${++n}`;
      accounts.set(id, "pending");
      return id;
    },
    async onboardingLink(accountId, returnUrl) {
      calls.push(`link:${accountId}`);
      return `https://connect.stripe.test/onboard/${accountId}?return=${encodeURIComponent(returnUrl)}`;
    },
    async transfersStatus(accountId) {
      calls.push(`status:${accountId}`);
      return accounts.get(accountId) ?? "unrequested";
    },
  };
  return { provider, accounts, calls };
}
