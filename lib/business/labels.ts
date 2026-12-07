export const DEAL_STATUS: Record<string, string> = {
  draft: "Draft", pending_approval: "Waiting for review", active: "On sale", paused: "Paused", expired: "Ended",
};
export const PAYOUT_STATUS: Record<string, string> = {
  not_started: "Not set up", pending: "Stripe is reviewing your details", active: "Ready", restricted: "Stripe needs more information",
};
export const MERCHANT_STATUS: Record<string, string> = {
  applied: "Application under review", approved: "Approved to sell", suspended: "Not selling right now",
};
