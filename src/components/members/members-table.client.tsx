"use client";

import { type ReactNode, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { DataFilter } from "@bloomper/fgv-web-ui/shell/data-filter";
import { DataTable, type DataTableColumnDef, SortableHeader } from "@/components/data-table.client";
import { matchesWords, TableSearch } from "@/components/table-search.client";
import { MEMBER_HOWS, MEMBER_STATUSES } from "@/lib/members/schema";

export type MemberRow = {
  id: string;
  /** Null for a support member who is not a spexare; the account holds the membership (spec 4.2). */
  spexareId: string | null;
  name: string;
  year: number;
  lifetime: boolean;
  status: string;
  how: string | null;
  note: string | null;
  optedOut: boolean;
  family: boolean;
  support: boolean;
  wasMemberLastYear?: boolean;
};

/** Those who count as members: paid or granted. */
export const COUNTING = ["PAID", "WAIVED"];
const KINDS = ["lifetime", "family", "support", "optedOut"] as const;
const LAST_YEAR = ["yes", "no"] as const;

const kindOf = (member: MemberRow, kind: (typeof KINDS)[number]) =>
  kind === "lifetime"
    ? member.lifetime
    : kind === "family"
      ? member.family
      : kind === "support"
        ? member.support
        : member.optedOut;

/**
 * The members of a year, filtered and sorted here as in the other FGV applications: search on name and note, and a
 * filter for each of status, how they paid, whether they were members last year and the kind of membership. By default
 * only those who count (paid or granted) are shown. `toolbarStart` goes first in the toolbar, e.g. the year.
 */
export function MembersTable({ rows, toolbarStart }: { rows: MemberRow[]; toolbarStart?: ReactNode }) {
  const t = useTranslations("Members");
  const tc = useTranslations("Common");
  const [query, setQuery] = useState("");
  const [statuses, setStatuses] = useState<Set<string>>(new Set(COUNTING));
  const [hows, setHows] = useState<Set<string> | null>(null);
  const [lastYear, setLastYear] = useState<Set<string> | null>(null);
  const [kinds, setKinds] = useState<Set<string> | null>(null);
  const defaultStatuses = statuses.size === COUNTING.length && COUNTING.every((status) => statuses.has(status));
  const active = query.trim() !== "" || !defaultStatuses || hows !== null || lastYear !== null || kinds !== null;
  const filtered = useMemo(
    () =>
      rows.filter(
        (member) =>
          statuses.has(member.status) &&
          (!hows || (member.how !== null && hows.has(member.how))) &&
          (!lastYear || lastYear.has(member.wasMemberLastYear ? "yes" : "no")) &&
          (!kinds || KINDS.some((kind) => kinds.has(kind) && kindOf(member, kind))) &&
          matchesWords(query, member.name, member.note)
      ),
    [rows, statuses, hows, lastYear, kinds, query]
  );
  const columns = useMemo(
    (): DataTableColumnDef<MemberRow>[] => [
      {
        accessorKey: "name",
        sortFn: "alphanumeric",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("name")}
          />
        ),
        cell: ({ row }) => {
          const member = row.original;
          const marks = [
            member.lifetime && t("lifetimeFrom", { year: member.year }),
            member.family && t("family"),
            member.support && t("support"),
            member.optedOut && t("optedOut"),
          ].filter((mark): mark is string => !!mark);

          return (
            <div className="flex min-w-40 flex-wrap items-center gap-x-2 gap-y-1 whitespace-normal">
              {member.spexareId ? (
                <Link
                  className="text-link hover:text-link/80 font-medium"
                  href={`/board/members/${member.spexareId}`}
                >
                  {member.name}
                </Link>
              ) : (
                <span className="font-medium">{member.name}</span>
              )}
              {marks.map((mark) => (
                <Badge
                  key={mark}
                  variant="outline"
                >
                  {mark}
                </Badge>
              ))}
            </div>
          );
        },
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("status")}
          />
        ),
        cell: ({ row }) => (
          <Badge variant={COUNTING.includes(row.original.status) ? "secondary" : "outline"}>
            {t(`statuses.${row.original.status}`)}
          </Badge>
        ),
      },
      {
        accessorKey: "how",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("how")}
          />
        ),
        cell: ({ row }) => (row.original.how ? t(`hows.${row.original.how}`) : ""),
        meta: { className: "hidden sm:table-cell" },
      },
      {
        accessorKey: "note",
        header: t("note"),
        cell: ({ row }) => <span className="whitespace-normal">{row.original.note ?? ""}</span>,
        meta: { className: "hidden md:table-cell" },
      },
    ],
    [t]
  );
  const reset = () => {
    setQuery("");
    setStatuses(new Set(COUNTING));
    setHows(null);
    setLastYear(null);
    setKinds(null);
  };

  return (
    <DataTable
      columns={columns}
      data={filtered}
      filtered={active}
      initialSorting={[{ id: "name", desc: false }]}
      initialPageSize={25}
      empty={<DataEmpty title={t("empty")} />}
    >
      <div className="flex flex-wrap items-center gap-2">
        {toolbarStart}
        <TableSearch
          value={query}
          onChange={setQuery}
          placeholder={t("searchPlaceholder")}
        />
        <DataFilter
          title={t("status")}
          options={MEMBER_STATUSES.map((status, index) => ({
            label: t(`statuses.${status}`),
            value: status,
            sortKey: String(index),
          }))}
          selectedValues={statuses}
          onSelect={setStatuses}
          onClear={() => setStatuses(new Set(COUNTING))}
        />
        <DataFilter
          title={t("how")}
          options={MEMBER_HOWS.map((how) => ({ label: t(`hows.${how}`), value: how }))}
          selectedValues={hows ?? new Set()}
          onSelect={(values) => setHows(values.size > 0 ? values : null)}
          onClear={() => setHows(null)}
        />
        <DataFilter
          title={t("lastYear")}
          options={LAST_YEAR.map((value, index) => ({
            label: value === "yes" ? t("wasMember") : t("wasNotMember"),
            value,
            sortKey: String(index),
          }))}
          selectedValues={lastYear ?? new Set()}
          onSelect={(values) => setLastYear(values.size > 0 ? values : null)}
          onClear={() => setLastYear(null)}
        />
        <DataFilter
          title={t("kind")}
          options={KINDS.map((kind, index) => ({ label: t(`kinds.${kind}`), value: kind, sortKey: String(index) }))}
          selectedValues={kinds ?? new Set()}
          onSelect={(values) => setKinds(values.size > 0 ? values : null)}
          onClear={() => setKinds(null)}
        />
        {active && (
          <Button
            variant="ghost"
            onClick={reset}
            className="h-8 px-2 lg:px-3"
          >
            <X className="mr-2 h-4 w-4" />
            {tc("reset")}
          </Button>
        )}
      </div>
    </DataTable>
  );
}
