"use client";

// The traveler's pass and redemptions are kept on their phone so coupons
// still open with no cell signal. When accounts are added (Supabase), this
// becomes a cache of the server record.

export type StoredPass = { name: string; plan: string; until: string; email?: string };
export type Redemption = { rid: string; at: number; confirmedAt?: number };

const PASS_KEY = "npd-pass";
const REDEEM_KEY = "npd-redeemed";
export const COUPON_MS = 24 * 60 * 60 * 1000;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: the page still works for this visit */
  }
  window.dispatchEvent(new Event("npd-pass-change"));
}

export function getPass(): StoredPass | null {
  const p = read<StoredPass | null>(PASS_KEY, null);
  if (p && Date.parse(p.until) < Date.now()) return null;
  return p;
}

export const setPass = (p: StoredPass | null) => write(PASS_KEY, p);

export function getRedemption(dealId: string): Redemption | null {
  const all = read<Record<string, Redemption>>(REDEEM_KEY, {});
  const r = all[dealId];
  return r && Date.now() - r.at < COUPON_MS ? r : null;
}

export function hasEverRedeemed(dealId: string): boolean {
  return Boolean(read<Record<string, Redemption>>(REDEEM_KEY, {})[dealId]);
}

export function redeem(dealId: string): Redemption {
  const all = read<Record<string, Redemption>>(REDEEM_KEY, {});
  const r = { rid: String(100000 + Math.floor(Math.random() * 900000)), at: Date.now() };
  all[dealId] = r;
  write(REDEEM_KEY, all);
  return r;
}

export function passUntil(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });

// Staff confirmation: the counter taps "Mark as used" on the traveler's phone.
// TODO(supabase): record this on the server so it counts in the business dashboard.
export function confirmRedemption(dealId: string): Redemption | null {
  const all = read<Record<string, Redemption & { confirmedAt?: number }>>(REDEEM_KEY, {});
  if (!all[dealId]) return null;
  all[dealId].confirmedAt = Date.now();
  write(REDEEM_KEY, all);
  return all[dealId];
}

const SAVED_KEY = "npd-saved";

export const getSaved = (): string[] => read<string[]>(SAVED_KEY, []);

export function toggleSaved(dealId: string): boolean {
  const saved = getSaved();
  const next = saved.includes(dealId) ? saved.filter((id) => id !== dealId) : [...saved, dealId];
  write(SAVED_KEY, next);
  return next.includes(dealId);
}
