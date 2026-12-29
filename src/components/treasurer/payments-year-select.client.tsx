"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { YearSelect, yearRange } from "@/components/year-select.client";

/** How long payments are kept after their year (spec 7). */
const YEARS_KEPT = 7;

/** The year whose recorded payments and refunds are shown; a payment from an earlier year can still be refunded. */
export function PaymentsYearSelect({ year, thisYear }: { year: number; thisYear: number }) {
  const t = useTranslations("Treasurer");
  const router = useRouter();

  return (
    <YearSelect
      value={year}
      years={yearRange(thisYear, thisYear - YEARS_KEPT)}
      label={t("year")}
      onChange={(next) => next !== null && router.push(`/treasurer/payments?year=${next}`)}
    />
  );
}
