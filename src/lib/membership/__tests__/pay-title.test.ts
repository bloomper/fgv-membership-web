import { describe, expect, it } from "vitest";
import { payTitle } from "@/lib/membership/pay-title";

describe("payTitle", () => {
  it("names the year a request pays for, once even for a family", () => {
    expect(payTitle([{ year: 2027, lifetime: false }, { year: 2027, lifetime: false }], "sv")).toEqual({
      key: "payTitleYears",
      values: { years: "2027" },
    });
  });

  it("names several years in order, as a list in the language", () => {
    expect(payTitle([{ year: 2027, lifetime: false }, { year: 2026, lifetime: false }], "sv").values).toEqual({
      years: "2026 och 2027",
    });
  });

  it("says a life membership and the year it starts", () => {
    expect(payTitle([{ year: 2027, lifetime: true }], "sv")).toEqual({ key: "payTitleLifetime", values: { year: 2027 } });
  });

  it("falls back to the plain heading when it pays for nothing it can name", () => {
    expect(payTitle([], "sv").key).toBe("payTitle");
  });
});
