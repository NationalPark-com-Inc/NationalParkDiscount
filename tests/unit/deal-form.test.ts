import { describe, expect, it } from "vitest";
import { parseDealForm, parseDollars } from "@/lib/deals/form";

describe("parseDollars", () => {
  it.each([["89", 8900], ["89.00", 8900], ["89.5", 8950], ["$89.99", 8999], ["1,250", 125000], [" 65 ", 6500]])("%s → %i", (s, c) => {
    expect(parseDollars(s)).toBe(c);
  });
  it.each(["$1,2", "-5", "abc", "", "1.234", "0", "12,34"])("rejects %s", (s) => expect(parseDollars(s)).toBeNull());
});

const known = { categories: ["things-to-do"], towns: ["cody-wy"], photos: ["home-teton-trail"] };
const good: Record<string, string | string[]> = {
  title: "Guided Trail Ride in the Absarokas", summary: "One- or two-hour rides with a wrangler, west of Cody.",
  category: "things-to-do", towns: ["cody-wy"],
  description: "Saddle up at a working ranch and ride through sagebrush and pine with views of the Shoshone River valley.",
  included: "Guided ride\nHelmet", notIncluded: "Gratuity", duration: "1 or 2 hours", goodFor: "Ages 8+",
  practicalInfo: "", restrictions: "Weight limit 240 lb", cancellation: "Reschedule 24 hours ahead.",
  redemption: "Show your voucher at check-in.", scheduling: "yes", schedulingInstructions: "Call to book a time.",
  saleStart: "2027-03-01", saleEnd: "2027-09-15", validFrom: "2027-05-15", validUntil: "2027-10-15", blackout: "",
  maxPerOrder: "6", photo: "home-teton-trail", rightsConfirmed: "yes",
  option_label_0: "1-hour ride", option_regular_0: "85", option_deal_0: "65", option_cap_0: "",
  option_label_1: "2-hour ride", option_regular_1: "120", option_deal_1: "89", option_cap_1: "40",
};

describe("parseDealForm", () => {
  it("parses a complete deal", () => {
    const r = parseDealForm(good, known);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.included).toEqual(["Guided ride", "Helmet"]);
    expect(r.value.options).toEqual([
      { id: null, label: "1-hour ride", regularCents: 8500, dealCents: 6500, cap: null },
      { id: null, label: "2-hour ride", regularCents: 12000, dealCents: 8900, cap: 40 },
    ]);
    expect(r.value.scheduling).toBe(true);
  });
  it.each([
    ["option_deal_0", { option_deal_0: "85" }],
    ["option_regular_0", { option_regular_0: "$1,2" }],
    ["validUntil", { validUntil: "2027-05-01" }],
    ["saleEnd", { saleEnd: "2027-02-01" }],
    ["options", { option_label_0: "", option_regular_0: "", option_deal_0: "", option_label_1: "", option_regular_1: "", option_deal_1: "", option_cap_1: "" }],
    ["schedulingInstructions", { schedulingInstructions: "" }],
    ["rightsConfirmed", { rightsConfirmed: "" }],
    ["towns", { towns: [] }],
    ["category", { category: "nope" }],
    ["maxPerOrder", { maxPerOrder: "0" }],
    ["option_cap_1", { option_cap_1: "-3" }],
    ["saleStart", { saleStart: "2027-02-30" }],
  ])("flags %s", (field, patch) => {
    const r = parseDealForm({ ...good, ...patch }, known);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toContain(field);
  });
});
