import { describe, expect, it } from "vitest";
import { validateApplication } from "@/lib/merchants/validate";

const base = {
  businessName: "Elk Ridge Outfitters", contactName: "Pat Doe", email: "pat@elkridge.example", phone: "(307) 555-0199",
  website: "", town: "cody-wy", categories: ["things-to-do"], description: "Guided trail rides in the Absaroka foothills.",
  address1: "1 Example Rd", city: "Cody", state: "WY", postal: "82414", guidedInPark: false, cuaNumber: "", agree: true,
};
const known = { towns: ["cody-wy", "gardiner-mt"], categories: ["things-to-do", "dining-drinks"] };

describe("validateApplication", () => {
  it("accepts a complete application and normalizes it", () => {
    const r = validateApplication({ ...base, email: " Pat@ElkRidge.example ", website: "elkridge.example" }, known);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.email).toBe("pat@elkridge.example");
      expect(r.value.website).toBe("https://elkridge.example");
    }
  });
  it.each([
    ["agree", { agree: false }],
    ["email", { email: "nope" }],
    ["town", { town: "atlantis-zz" }],
    ["categories", { categories: [] }],
    ["categories", { categories: ["nope"] }],
    ["description", { description: "short" }],
    ["cuaNumber", { guidedInPark: true, cuaNumber: "" }],
    ["businessName", { businessName: " " }],
    ["postal", { postal: "abc" }],
    ["state", { state: "Wyoming" }],
  ])("flags %s", (field, patch) => {
    const r = validateApplication({ ...base, ...patch } as typeof base, known);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toContain(field);
  });
});
