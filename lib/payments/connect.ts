// Stripe Connect for paying businesses, behind a small interface so tests can use a fake.
// Accounts v2, marketplace setup: express dashboard, platform collects fees and owns losses,
// recipient configuration with stripe_transfers (we charge customers ourselves and transfer later).
import Stripe from "stripe";

export type TransfersStatus = "active" | "pending" | "restricted" | "unrequested";

export interface ConnectProvider {
  createRecipient(m: { email: string; displayName: string }): Promise<string>;
  onboardingLink(accountId: string, returnUrl: string, refreshUrl: string): Promise<string>;
  transfersStatus(accountId: string): Promise<TransfersStatus>;
}

export function stripeConnect(secretKey: string): ConnectProvider {
  const stripe = new Stripe(secretKey);
  return {
    async createRecipient({ email, displayName }) {
      const account = await stripe.v2.core.accounts.create({
        contact_email: email,
        display_name: displayName,
        dashboard: "express",
        identity: { country: "us" },
        defaults: { responsibilities: { fees_collector: "application", losses_collector: "application" } },
        configuration: { recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } } },
      });
      return account.id;
    },
    async onboardingLink(accountId, returnUrl, refreshUrl) {
      const link = await stripe.v2.core.accountLinks.create({
        account: accountId,
        use_case: {
          type: "account_onboarding",
          account_onboarding: { return_url: returnUrl, refresh_url: refreshUrl },
        },
      });
      return link.url;
    },
    async transfersStatus(accountId) {
      const account = await stripe.v2.core.accounts.retrieve(accountId, { include: ["configuration.recipient"] });
      const status = account.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status;
      if (status === "active") return "active";
      if (status === "pending") return "pending";
      if (status === "restricted" || status === "rejected") return "restricted";
      return "unrequested";
    },
  };
}

export function connectFromEnv(): ConnectProvider | null {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? stripeConnect(key) : null;
}
