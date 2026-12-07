import { describe, expect, it } from "vitest";
import { parseDealFilter } from "@/lib/catalog/filters";

const known = { parks: ["yellowstone", "grand-teton"], towns: ["cody-wy"], categories: ["dining-drinks"] };

describe("parseDealFilter", () => {
  it("defaults to relevance with no filters", () => {
    expect(parseDealFilter({}, known)).toEqual({ sort: "relevance" });
  });
  it("keeps known values", () => {
    expect(parseDealFilter({ park: "yellowstone", town: "cody-wy", category: "dining-drinks", sort: "price-asc", q: " horse " }, known))
      .toEqual({ park: "yellowstone", town: "cody-wy", category: "dining-drinks", sort: "price-asc", q: "horse" });
  });
  it("drops unknown and malformed values", () => {
    expect(parseDealFilter({ park: "x", town: ["cody-wy", "y"], category: "nope", sort: "bogus", q: "" }, known))
      .toEqual({ sort: "relevance" });
  });
  it("caps very long searches", () => {
    expect(parseDealFilter({ q: "a".repeat(500) }, known).q).toHaveLength(80);
  });
});
