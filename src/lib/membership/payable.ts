/**
 * What a member can pay for now. A year is offered when it is this year or later, it has a fee, and the member has no
 * membership for it yet (paid, granted, or asked for and waiting); a life membership covers its year and every year
 * after it. Each year has one fee of each kind, so the member picks one year and one kind.
 *
 * The kind follows who holds the membership (spec 4.2): a spexare pays standard, family or life fees, and an account
 * that is not linked to a spexare only support fees.
 */

export type PayableFee = { id: string; year: number | null; kind: string; lifetime: boolean; amount: number };
export type OwnMembership = { year: number; lifetime: boolean; status: string };

/** Statuses that take a year: paid or granted, or waiting for payment. */
const TAKEN = new Set(["PAID", "WAIVED", "PENDING", "REPORTED"]);
const KIND_ORDER = ["STANDARD", "SUPPORT", "FAMILY"];

export function payable<T extends PayableFee>(
  allFees: T[],
  memberships: OwnMembership[],
  thisYear: number,
  linked = true
) {
  const fees = allFees.filter((fee) => (linked ? fee.kind !== "SUPPORT" : fee.kind === "SUPPORT"));
  const taken = memberships.filter((membership) => TAKEN.has(membership.status));
  const lifetimeFrom = taken
    .filter((membership) => membership.lifetime)
    .reduce<number | null>(
      (first, membership) => (first === null ? membership.year : Math.min(first, membership.year)),
      null
    );
  const covered = (year: number) =>
    (lifetimeFrom !== null && lifetimeFrom <= year) ||
    taken.some((membership) => !membership.lifetime && membership.year === year);
  const yearly = fees.filter((fee) => !fee.lifetime && fee.year !== null && fee.year >= thisYear && !covered(fee.year));
  const years = [...new Set(yearly.map((fee) => fee.year as number))].sort((a, b) => a - b);

  return {
    lifetimeMember: lifetimeFrom !== null,
    years: years.map((year) => ({
      year,
      fees: yearly
        .filter((fee) => fee.year === year)
        .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)),
    })),
    lifetime:
      lifetimeFrom === null
        ? (fees
            .filter((fee) => fee.lifetime && (fee.year === null || fee.year <= thisYear))
            .sort((a, b) => a.amount - b.amount)[0] ?? null)
        : null,
  };
}
