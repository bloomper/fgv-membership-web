"use client";

import { useMemo, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Archive, Copy, MoreHorizontal, Pencil, Plus, RotateCcw, X } from "lucide-react";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@bloomper/fgv-web-ui/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@bloomper/fgv-web-ui/ui/dropdown-menu";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { copyFeesAction, retireFeeAction, retireYearAction } from "@/app/(app)/admin/fees/actions.server";
import { FeeForm, type FeeRow } from "@/components/admin/fee-form.client";
import { DataFilter } from "@bloomper/fgv-web-ui/shell/data-filter";
import { DataTable, type DataTableColumnDef, SortableHeader } from "@/components/data-table.client";
import { matchesWords, TableSearch } from "@/components/table-search.client";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { FEE_KINDS } from "@/lib/fees/schema";
import { formatAmount } from "@/utils/format";

const KIND_ORDER = ["STANDARD", "SUPPORT", "FAMILY", "LIFETIME"];
const STATUSES = ["offered", "retired"] as const;
/** The year filter's value for the life fees, which belong to no year. */
const LIFETIME = "lifetime";

type YearRow = { id: string; year: number; fees: FeeRow[]; offered: number };
type Editing = { fee: FeeRow | null; year: number };

/** A year's state: offered (this year or later, or still in use), partly retired, or retired. */
function yearState(row: YearRow, thisYear: number) {
  if (row.offered === 0) {
    return "retired";
  }
  if (row.offered < row.fees.length) {
    return "partly";
  }
  return row.year === thisYear ? "current" : row.year > thisYear ? "upcoming" : "offered";
}

/**
 * The fees in two tables: the years, each with its fees in brief and what can be done with the whole year (take it out of
 * use or offer it again, copy it to the next year, add a fee), and every fee, filtered by year, kind and status and paged.
 * Picking a year in the first table shows its fees in the second. A fee is added or changed in a dialog.
 */
export function FeesOverview({ fees, thisYear }: { fees: FeeRow[]; thisYear: number }) {
  const t = useTranslations("Fees");
  const tc = useTranslations("Common");
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [query, setQuery] = useState("");
  const [years, setYears] = useState<Set<string> | null>(null);
  const [kinds, setKinds] = useState<Set<string> | null>(null);
  const [statuses, setStatuses] = useState<Set<string> | null>(null);
  const yearRows = useMemo((): YearRow[] => {
    const byYear = new Map<number, FeeRow[]>();

    fees
      .filter((fee) => fee.kind !== "LIFETIME" && fee.year !== null)
      .forEach((fee) => byYear.set(fee.year as number, [...(byYear.get(fee.year as number) ?? []), fee]));
    return [...byYear.entries()].map(([year, forYear]) => ({
      id: String(year),
      year,
      fees: [...forYear].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)),
      offered: forYear.filter((fee) => !fee.retired).length,
    }));
  }, [fees]);
  const latest = yearRows.reduce<number | null>((max, row) => (max === null || row.year > max ? row.year : max), null);
  // A new fee is most often for the year after the latest one
  const nextYear = Math.max(thisYear, (latest ?? thisYear - 1) + 1);
  const yearKey = (fee: FeeRow) => (fee.kind === "LIFETIME" || fee.year === null ? LIFETIME : String(fee.year));
  const active = query.trim() !== "" || years !== null || kinds !== null || statuses !== null;
  const filtered = useMemo(
    () =>
      fees.filter(
        (fee) =>
          (!years || years.has(yearKey(fee))) &&
          (!kinds || kinds.has(fee.kind)) &&
          (!statuses || statuses.has(fee.retired ? "retired" : "offered")) &&
          matchesWords(query, fee.nameSv, fee.nameEn)
      ),
    [fees, years, kinds, statuses, query]
  );
  const run = (work: () => Promise<void>) => startTransition(work);
  const yearColumns = useMemo(
    (): DataTableColumnDef<YearRow>[] => [
      {
        accessorKey: "year",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("year")}
          />
        ),
        cell: ({ row }) => <span className="font-semibold tabular-nums">{row.original.year}</span>,
        meta: { className: "w-24" },
      },
      {
        id: "fees",
        header: t("fees"),
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1 whitespace-normal">
            {row.original.fees.map((fee) => (
              <Badge
                key={fee.id}
                variant="outline"
                className={fee.retired ? "text-muted-foreground line-through" : undefined}
              >
                {t(`kinds.${fee.kind}`)} {formatAmount(fee.amount)}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: "state",
        header: t("status"),
        cell: ({ row }) => {
          const state = yearState(row.original, thisYear);

          return (
            <Badge
              variant={
                state === "current"
                  ? "default"
                  : state === "retired"
                    ? "outline"
                    : state === "partly"
                      ? "outline"
                      : "secondary"
              }
            >
              {t(`yearStates.${state}`)}
            </Badge>
          );
        },
        meta: { className: "hidden sm:table-cell w-32" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{t("actions")}</span>,
        cell: ({ row }) => {
          const { year, offered } = row.original;

          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    disabled={pending}
                    aria-label={t("yearMenu", { year })}
                  />
                }
              >
                <MoreHorizontal className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setEditing({ fee: null, year })}>
                  <Plus />
                  {t("addForYear", { year })}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    run(async () => {
                      const result = await copyFeesAction(year);

                      feedback(result, result.ok ? t("copied", { count: result.data, year: year + 1 }) : undefined);
                    })
                  }
                >
                  <Copy />
                  {t("copyTo", { year: year + 1 })}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {offered > 0 && (
                  <DropdownMenuItem
                    onClick={() =>
                      run(async () => {
                        feedback(await retireYearAction(year, true), t("yearRetired", { year }));
                      })
                    }
                  >
                    <Archive />
                    {t("retireYear")}
                  </DropdownMenuItem>
                )}
                {offered < row.original.fees.length && (
                  <DropdownMenuItem
                    onClick={() =>
                      run(async () => {
                        feedback(await retireYearAction(year, false), t("yearRestored", { year }));
                      })
                    }
                  >
                    <RotateCcw />
                    {t("restoreYear")}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
        meta: { className: "w-12 text-right" },
      },
    ],
    [t, thisYear, pending, feedback]
  );
  const feeColumns = useMemo(
    (): DataTableColumnDef<FeeRow>[] => [
      {
        id: "year",
        accessorFn: (fee) => (fee.kind === "LIFETIME" || fee.year === null ? -1 : fee.year),
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("year")}
          />
        ),
        cell: ({ row }) => {
          const fee = row.original;

          return fee.kind === "LIFETIME" ? (
            <span className="text-muted-foreground">{fee.year ? t("fromYear", { year: fee.year }) : "—"}</span>
          ) : (
            <span className="tabular-nums">{fee.year}</span>
          );
        },
        meta: { className: "w-24" },
      },
      {
        id: "kind",
        accessorFn: (fee) => KIND_ORDER.indexOf(fee.kind),
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("kind")}
          />
        ),
        cell: ({ row }) => t(`kinds.${row.original.kind}`),
        meta: { className: "hidden sm:table-cell" },
      },
      {
        accessorKey: "nameSv",
        sortFn: "alphanumeric",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("name")}
          />
        ),
        cell: ({ row }) => (
          <div className="flex min-w-36 flex-col whitespace-normal">
            <span className="font-medium">{row.original.nameSv}</span>
            <span className="text-muted-foreground text-xs">{row.original.nameEn}</span>
          </div>
        ),
      },
      {
        accessorKey: "amount",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("amountShort")}
          />
        ),
        cell: ({ row }) => <span className="tabular-nums">{formatAmount(row.original.amount)}</span>,
      },
      {
        id: "status",
        accessorFn: (fee) => (fee.retired ? 1 : 0),
        header: t("status"),
        cell: ({ row }) => (
          <Badge variant={row.original.retired ? "outline" : "secondary"}>
            {row.original.retired ? t("retired") : t("offered")}
          </Badge>
        ),
        meta: { className: "hidden md:table-cell" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{t("actions")}</span>,
        cell: ({ row }) => {
          const fee = row.original;

          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    disabled={pending}
                    aria-label={t("openMenu", { name: fee.nameSv })}
                  />
                }
              >
                <MoreHorizontal className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setEditing({ fee, year: fee.year ?? thisYear })}>
                  <Pencil />
                  {t("edit")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    run(async () => {
                      feedback(
                        await retireFeeAction(fee.id, !fee.retired),
                        fee.retired ? t("restored") : t("retiredDone")
                      );
                    })
                  }
                >
                  {fee.retired ? <RotateCcw /> : <Archive />}
                  {fee.retired ? t("restore") : t("retire")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
        meta: { className: "w-12 text-right" },
      },
    ],
    [t, thisYear, pending, feedback]
  );
  const reset = () => {
    setQuery("");
    setYears(null);
    setKinds(null);
    setStatuses(null);
  };

  return (
    <div className="flex flex-col gap-8">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t("yearsTitle")}</h2>
          <Button onClick={() => setEditing({ fee: null, year: nextYear })}>
            <Plus />
            {t("add")}
          </Button>
        </div>
        <DataTable
          columns={yearColumns}
          data={yearRows}
          initialSorting={[{ id: "year", desc: true }]}
          initialPageSize={10}
          onRowClick={(row) => setYears(new Set([row.id]))}
          empty={<DataEmpty description={t("noneYet")} />}
        />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("feesTitle")}</h2>
        <DataTable
          columns={feeColumns}
          data={filtered}
          filtered={active}
          initialSorting={[{ id: "year", desc: true }]}
          initialPageSize={15}
          empty={<DataEmpty description={t("noneYet")} />}
        >
          <div className="flex flex-wrap items-center gap-2">
            <TableSearch
              value={query}
              onChange={setQuery}
              placeholder={t("searchPlaceholder")}
            />
            <DataFilter
              title={t("year")}
              options={[
                { label: t("lifetimeTitle"), value: LIFETIME, sortKey: "0" },
                ...yearRows.map((row) => ({
                  label: String(row.year),
                  value: row.id,
                  sortKey: String(10000 - row.year),
                })),
              ]}
              selectedValues={years ?? new Set()}
              onSelect={(values) => setYears(values.size > 0 ? values : null)}
              onClear={() => setYears(null)}
            />
            <DataFilter
              title={t("kind")}
              options={FEE_KINDS.map((kind) => ({
                label: t(`kinds.${kind}`),
                value: kind,
                sortKey: String(KIND_ORDER.indexOf(kind)),
              }))}
              selectedValues={kinds ?? new Set()}
              onSelect={(values) => setKinds(values.size > 0 ? values : null)}
              onClear={() => setKinds(null)}
            />
            <DataFilter
              title={t("status")}
              options={STATUSES.map((status, index) => ({
                label: status === "retired" ? t("retired") : t("offered"),
                value: status,
                sortKey: String(index),
              }))}
              selectedValues={statuses ?? new Set()}
              onSelect={(values) => setStatuses(values.size > 0 ? values : null)}
              onClear={() => setStatuses(null)}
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
      </section>
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing?.fee ? t("editTitle") : t("add")}</DialogTitle>
            <DialogDescription>{t("dialogHint")}</DialogDescription>
          </DialogHeader>
          {editing && (
            <FeeForm
              fee={editing.fee}
              defaultYear={editing.year}
              thisYear={thisYear}
              onSaved={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
