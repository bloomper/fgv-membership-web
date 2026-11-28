"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { YearSelect } from "@/components/year-select.client";

/** The year of the members list; a change loads that year's members. */
export function MembersYearSelect({ year, years }: { year: number; years: number[] }) {
  const t = useTranslations("Members");
  const router = useRouter();

  return (
    <YearSelect
      value={year}
      years={years}
      label={t("year")}
      className="h-8"
      onChange={(next) => next !== null && router.push(`/board/members?year=${next}`)}
    />
  );
}
