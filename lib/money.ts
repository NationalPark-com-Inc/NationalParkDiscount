// Money is integer cents everywhere; format only when rendering.

const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const withCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });

export function formatCents(cents: number): string {
  return cents % 100 === 0 ? whole.format(cents / 100) : withCents.format(cents / 100);
}

/** What the customer saves. The percent is rounded down so we never overstate a discount. */
export function savings(regularCents: number, dealCents: number): { cents: number; percent: number } {
  if (dealCents >= regularCents || regularCents <= 0) return { cents: 0, percent: 0 };
  const cents = regularCents - dealCents;
  return { cents, percent: Math.floor((cents * 100) / regularCents) };
}
