"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Banknote, X } from "lucide-react";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@bloomper/fgv-web-ui/ui/dialog";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { DataFilter } from "@bloomper/fgv-web-ui/shell/data-filter";
import { DataTable, type DataTableColumnDef, SortableHeader } from "@/components/data-table.client";
import type { ChecklistOption } from "@/components/checklist.client";
import { matchesWords, TableSearch } from "@/components/table-search.client";
import { RecordPaymentForm } from "@/components/treasurer/record-payment-form.client";
import { RefundForm } from "@/components/treasurer/refund-form.client";
import { UndoButton } from "@/components/treasurer/undo-button.client";
import { formatAmount, formatDate } from "@/utils/format";

export type WaitingRow = {
  id: string;
  reference: string;
  name: string;
  forWhat: string;
  amount: number;
  paid: number;
  status: "OPEN" | "REPORTED";
  paidBy: string | null;
  createdAt: string;
  family: boolean;
  familyNote: string | null;
  familyIncomplete: boolean;
};

export type RecordedRow = {
  id: string;
  paidOn: string;
  reference: string;
  name: string;
  amount: number;
  how: string;
  fromBank: boolean;
  requestId: string;
  /** What can still be paid back of what was paid for the request */
  refundable: number;
  /** The memberships that count and could end with a refund, each year once */
  memberships: ChecklistOption[];
};

export type RefundRow = {
  id: string;
  refundedOn: string;
  reference: string;
  name: string;
  amount: number;
  ended: string;
  note: string;
};

const STATUSES = ["REPORTED", "OPEN"] as const;

/** The requests that wait for money; recording a payment opens a dialog with the request's details. */
export function WaitingTable({ rows, today }: { rows: WaitingRow[]; today: string }) {
  const t = useTranslations("Treasurer");
  const tc = useTranslations("Common");
  const [query, setQuery] = useState("");
  const [statuses, setStatuses] = useState<Set<string> | null>(null);
  const [recording, setRecording] = useState<string | null>(null);
  const shown = rows.find((row) => row.id === recording) ?? null;
  const active = query.trim() !== "" || statuses !== null;
  const filtered = useMemo(
    () =>
      rows.filter(
        (row) =>
          (!statuses || statuses.has(row.status)) &&
          matchesWords(query, row.reference, row.name, row.forWhat, row.paidBy, row.familyNote)
      ),
    [rows, statuses, query]
  );
  const columns = useMemo(
    (): DataTableColumnDef<WaitingRow>[] => [
      {
        accessorKey: "reference",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("reference")}
          />
        ),
        cell: ({ row }) => <span className="font-mono font-semibold">{row.original.reference}</span>,
      },
      {
        accessorKey: "name",
        sortFn: "alphanumeric",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("who")}
          />
        ),
        cell: ({ row }) => (
          <div className="flex min-w-36 flex-col whitespace-normal">
            <span className="font-medium">{row.original.name}</span>
            <span className="text-muted-foreground text-xs">{row.original.forWhat}</span>
            {row.original.family && (
              <span className="text-xs">
                {t("family")}
                {row.original.familyIncomplete && (
                  <>
                    {" – "}
                    <Link
                      className="text-link hover:text-link/80"
                      href={`/board/requests/${row.original.id}/family`}
                      onClick={(event) => event.stopPropagation()}
                    >
                      {t("attachFamily")}
                    </Link>
                  </>
                )}
              </span>
            )}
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
        cell: ({ row }) => (
          <div className="flex flex-col tabular-nums">
            <span className="font-semibold">{formatAmount(row.original.amount - row.original.paid)}</span>
            {row.original.paid > 0 && (
              <span className="text-muted-foreground text-xs">
                {t("paidSoFar", { paid: row.original.paid, left: row.original.amount - row.original.paid })}
              </span>
            )}
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: t("statusHeader"),
        cell: ({ row }) => (
          <div className="flex flex-col items-start gap-1 whitespace-normal">
            <Badge variant={row.original.status === "REPORTED" ? "default" : "outline"}>
              {t(`status.${row.original.status}`)}
            </Badge>
            {row.original.status === "REPORTED" && row.original.paidBy && (
              <span className="text-muted-foreground text-xs">{t("paidBy", { name: row.original.paidBy })}</span>
            )}
          </div>
        ),
        meta: { className: "hidden md:table-cell" },
      },
      {
        accessorKey: "createdAt",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("asked")}
          />
        ),
        cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.createdAt)}</span>,
        meta: { className: "hidden lg:table-cell" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{t("record")}</span>,
        cell: ({ row }) => (
          <Button
            size="sm"
            variant={row.original.status === "REPORTED" ? "default" : "outline"}
            onClick={() => setRecording(row.original.id)}
            aria-label={t("recordFor", { reference: row.original.reference })}
          >
            <Banknote />
            <span className="hidden sm:inline">{t("record")}</span>
          </Button>
        ),
        meta: { className: "w-12 text-right" },
      },
    ],
    [t]
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={filtered}
        filtered={active}
        initialSorting={[{ id: "createdAt", desc: false }]}
        empty={
          <DataEmpty
            title={t("none")}
            description={null}
          />
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <TableSearch
            value={query}
            onChange={setQuery}
            placeholder={t("searchPlaceholder")}
          />
          <DataFilter
            title={t("statusHeader")}
            options={STATUSES.map((status, index) => ({
              label: t(`status.${status}`),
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
              onClick={() => {
                setQuery("");
                setStatuses(null);
              }}
              className="h-8 px-2 lg:px-3"
            >
              <X className="mr-2 h-4 w-4" />
              {tc("reset")}
            </Button>
          )}
        </div>
      </DataTable>
      <Dialog
        open={shown !== null}
        onOpenChange={(open) => !open && setRecording(null)}
      >
        <DialogContent className="sm:max-w-xl">
          {shown && (
            <>
              <DialogHeader>
                <DialogTitle>{t("recordTitle", { reference: shown.reference })}</DialogTitle>
                <DialogDescription>
                  {[shown.name, shown.forWhat, formatAmount(shown.amount - shown.paid)].join(" · ")}
                  {shown.familyNote && (
                    <>
                      <br />
                      {t("family")}: {shown.familyNote}
                    </>
                  )}
                </DialogDescription>
              </DialogHeader>
              <RecordPaymentForm
                key={shown.id}
                requestId={shown.id}
                amount={shown.amount - shown.paid}
                today={today}
                onDone={() => setRecording(null)}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The payments recorded in a year, newest first: they can be undone until the year ends, and refunded after it too. */
export function RecordedTable({ rows, today, undoable }: { rows: RecordedRow[]; today: string; undoable: boolean }) {
  const t = useTranslations("Treasurer");
  const tm = useTranslations("Members");
  const [query, setQuery] = useState("");
  const [refunding, setRefunding] = useState<string | null>(null);
  const shown = rows.find((row) => row.id === refunding) ?? null;
  const filtered = useMemo(() => rows.filter((row) => matchesWords(query, row.reference, row.name)), [rows, query]);
  const columns = useMemo(
    (): DataTableColumnDef<RecordedRow>[] => [
      {
        accessorKey: "paidOn",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("date")}
          />
        ),
        cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatDate(row.original.paidOn)}</span>,
      },
      {
        accessorKey: "reference",
        header: t("reference"),
        cell: ({ row }) => <span className="font-mono">{row.original.reference}</span>,
        meta: { className: "hidden sm:table-cell" },
      },
      {
        accessorKey: "name",
        sortFn: "alphanumeric",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("who")}
          />
        ),
        cell: ({ row }) => (
          <div className="flex min-w-32 flex-col whitespace-normal">
            {row.original.name}
            <span className="text-muted-foreground font-mono text-xs sm:hidden">{row.original.reference}</span>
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
        accessorKey: "how",
        header: t("how"),
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {tm.has(`hows.${row.original.how}`) ? tm(`hows.${row.original.how}`) : row.original.how}
            {row.original.fromBank && <span className="text-muted-foreground"> ({t("fromBank")})</span>}
          </span>
        ),
        meta: { className: "hidden md:table-cell" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{t("undo")}</span>,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            {row.original.refundable > 0 && (
              <Button
                size="sm"
                variant="ghost"
                aria-label={t("refundFor", { reference: row.original.reference })}
                onClick={() => setRefunding(row.original.id)}
              >
                {t("refund")}
              </Button>
            )}
            {undoable && (
              <UndoButton
                id={row.original.id}
                fromBank={row.original.fromBank}
              />
            )}
          </div>
        ),
        meta: { className: "w-20 text-right" },
      },
    ],
    [t, tm, undoable]
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={filtered}
        filtered={query.trim() !== ""}
        initialSorting={[{ id: "paidOn", desc: true }]}
        initialPageSize={10}
        empty={
          <DataEmpty
            title={t("noneRecorded")}
            description={null}
          />
        }
      >
        <TableSearch
          value={query}
          onChange={setQuery}
          placeholder={t("searchPlaceholder")}
        />
      </DataTable>
      <Dialog
        open={shown !== null}
        onOpenChange={(open) => !open && setRefunding(null)}
      >
        <DialogContent className="sm:max-w-xl">
          {shown && (
            <>
              <DialogHeader>
                <DialogTitle>{t("refundTitle", { reference: shown.reference })}</DialogTitle>
                <DialogDescription>
                  {shown.name}. {t("refundIntro")}
                </DialogDescription>
              </DialogHeader>
              <RefundForm
                key={shown.id}
                requestId={shown.requestId}
                left={shown.refundable}
                today={today}
                memberships={shown.memberships}
                onDone={() => setRefunding(null)}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The refunds recorded in a year, newest first. */
export function RefundsTable({ rows, undoable }: { rows: RefundRow[]; undoable: boolean }) {
  const t = useTranslations("Treasurer");
  const columns = useMemo(
    (): DataTableColumnDef<RefundRow>[] => [
      {
        accessorKey: "refundedOn",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("date")}
          />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums">{formatDate(row.original.refundedOn)}</span>
        ),
      },
      {
        accessorKey: "name",
        sortFn: "alphanumeric",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("who")}
          />
        ),
        cell: ({ row }) => (
          <div className="flex min-w-32 flex-col whitespace-normal">
            {row.original.name}
            <span className="text-muted-foreground font-mono text-xs">{row.original.reference}</span>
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
        accessorKey: "ended",
        header: t("ended"),
        cell: ({ row }) => row.original.ended || <span className="text-muted-foreground">{t("endedNone")}</span>,
      },
      {
        accessorKey: "note",
        header: t("note"),
        cell: ({ row }) => <span className="whitespace-normal">{row.original.note}</span>,
        meta: { className: "hidden md:table-cell" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{t("undo")}</span>,
        cell: ({ row }) =>
          undoable && (
            <UndoButton
              id={row.original.id}
              refund
            />
          ),
        meta: { className: "w-20 text-right" },
      },
    ],
    [t, undoable]
  );

  return (
    <DataTable
      columns={columns}
      data={rows}
      filtered={false}
      initialSorting={[{ id: "refundedOn", desc: true }]}
      initialPageSize={10}
      empty={
        <DataEmpty
          title={t("noRefunds")}
          description={null}
        />
      }
    />
  );
}
