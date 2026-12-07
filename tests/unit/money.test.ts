import { describe, expect, it } from "vitest";
import { formatCents, savings } from "@/lib/money";

describe("formatCents", () => {
  it("drops cents on whole dollars", () => expect(formatCents(6500)).toBe("$65"));
  it("keeps cents otherwise", () => expect(formatCents(6450)).toBe("$64.50"));
  it("groups thousands", () => expect(formatCents(123400)).toBe("$1,234"));
});

describe("savings", () => {
  it("rounds the percent down so it never overstates", () => {
    expect(savings(8500, 6500)).toEqual({ cents: 2000, percent: 23 });
    expect(savings(12000, 8900)).toEqual({ cents: 3100, percent: 25 });
  });
  it("handles exact percentages", () => expect(savings(20000, 14000).percent).toBe(30));
  it("reports no saving when the deal isn't cheaper", () => {
    expect(savings(5000, 5000)).toEqual({ cents: 0, percent: 0 });
    expect(savings(5000, 6000)).toEqual({ cents: 0, percent: 0 });
  });
});
