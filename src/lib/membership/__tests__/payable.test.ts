import { describe, expect, it } from "vitest";
import { payable } from "@/lib/membership/payable";

const fee = (id: string, year: number | null, kind = "STANDARD", amount = 150) => ({
  id,
  year,
  kind,
  lifetime: kind === "LIFETIME",
  amount,
});

const fees = [
  fee("s25", 2025),
  fee("s26", 2026),
  fee("f26", 2026, "FAMILY", 250),
  fee("u26", 2026, "SUPPORT", 100),
  fee("s27", 2027),
  fee("life", null, "LIFETIME", 1500),
];

describe("payable", () => {
  it("offers this year and later, each year's kinds in order, and the life fee", () => {
    const offer = payable(fees, [], 2026);

    expect(offer.years.map((year) => year.year)).toEqual([2026, 2027]);
    // A spexare is not offered the support fee (spec 4.2)
    expect(offer.years[0].fees.map((candidate) => candidate.id)).toEqual(["s26", "f26"]);
    expect(offer.lifetime?.id).toBe("life");
    expect(offer.lifetimeMember).toBe(false);
  });

  it("leaves out the years the member has, paid or waiting, but not cancelled ones", () => {
    const offer = payable(
      fees,
      [
        { year: 2026, lifetime: false, status: "PAID" },
        { year: 2027, lifetime: false, status: "CANCELLED" },
      ],
      2026
    );

    expect(offer.years.map((year) => year.year)).toEqual([2027]);
  });

  it("leaves out a year that waits for payment", () => {
    expect(payable(fees, [{ year: 2026, lifetime: false, status: "PENDING" }], 2026).years.map((y) => y.year)).toEqual([
      2027,
    ]);
  });

  it("offers nothing to a life member", () => {
    const offer = payable(fees, [{ year: 2020, lifetime: true, status: "PAID" }], 2026);

    expect(offer.years).toEqual([]);
    expect(offer.lifetime).toBeNull();
    expect(offer.lifetimeMember).toBe(true);
  });

  it("starts a life membership this year when nothing is paid for it", () => {
    expect(payable(fees, [], 2026).lifetimeStart).toBe(2026);
  });

  it("offers a life membership to someone who paid this year, starting after the years already paid", () => {
    const offer = payable(
      fees,
      [
        { year: 2026, lifetime: false, status: "PAID" },
        { year: 2027, lifetime: false, status: "WAIVED" },
      ],
      2026
    );

    expect(offer.lifetime?.id).toBe("life");
    expect(offer.lifetimeStart).toBe(2028);
  });

  it("does not move a life membership past a year that is only waiting for payment", () => {
    expect(payable(fees, [{ year: 2026, lifetime: false, status: "PENDING" }], 2026).lifetimeStart).toBe(2026);
  });

  it("does not offer a life fee that starts in a later year", () => {
    expect(payable([fee("life28", 2028, "LIFETIME")], [], 2026).lifetime).toBeNull();
  });

  it("offers an account that is not linked to a spexare only the support fee, and no life membership", () => {
    const offer = payable(fees, [], 2026, false);

    expect(offer.years.map((year) => year.year)).toEqual([2026]);
    expect(offer.years[0].fees.map((candidate) => candidate.id)).toEqual(["u26"]);
    expect(offer.lifetime).toBeNull();
  });
});
