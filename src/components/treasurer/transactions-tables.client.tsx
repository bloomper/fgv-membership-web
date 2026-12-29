"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Link2 } from "lucide-react";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@bloomper/fgv-web-ui/ui/dialog";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import type { ChecklistOption } from "@/components/checklist.client";
import { DataTable, type DataTableColumnDef, SortableHeader } from "@/components/data-table.client";
import { matchesWords, TableSearch } from "@/components/table-search.client";
import { TransactionForm } from "@/components/treasurer/transaction-form.client";
import { formatAmount, formatDate } from "@/utils/format";

export type TransactionRow = {
  id: string;
  bookedOn: string;
  amount: number;
  payer: string | null;
  text: string | null;
  /** When a payment it was matched to was undone */
  releasedAt: string | null;
  suggested: { id: string; why: string }[];
};

export type ReportedRow = {
  id: string;
  reference: string;
  name: string;
  amount: number;
  paidBy: string | null;
  reportedAt: string | null;
};

/** The incoming transactions nothing has been matched to; matching one opens a dialog with the requests that wait. */
export function TransactionsTable({ rows, options }: { rows: TransactionRow[]; options: ChecklistOption[] }) {
  const t = useTranslations("Bank");
  const [query, setQuery] = useState("");
  const [matching, setMatching] = useState<string | null>(null);
  const shown = rows.find((row) => row.id === matching) ?? null;
  const filtered = useMemo(
    () => rows.filter((row) => matchesWords(query, row.payer, row.text, String(row.amount))),
    [rows, query]
  );
  const columns = useMemo(
    (): DataTableColumnDef<TransactionRow>[] => [
      {
        accessorKey: "bookedOn",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("date")}
          />
        ),
        cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatDate(row.original.bookedOn)}</span>,
      },
      {
        accessorKey: "amount",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("amount")}
          />
        ),
        cell: ({ row }) => <span className="font-semibold tabular-nums">{formatAmount(row.original.amount)}</span>,
      },
      {
        id: "payer",
        accessorFn: (row) => row.payer ?? "",
        sortFn: "alphanumeric",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("payer")}
          />
        ),
        cell: ({ row }) => (
          <div className="flex min-w-36 flex-col whitespace-normal">
            <span>{row.original.payer ?? ""}</span>
            {row.original.text && <span className="text-muted-foreground text-xs md:hidden">{row.original.text}</span>}
            {row.original.releasedAt && (
              <span className="text-muted-foreground text-xs">
                {t("released", { date: formatDate(row.original.releasedAt) ?? "" })}
              </span>
            )}
          </div>
        ),
      },
      {
        accessorKey: "text",
        header: t("text"),
        cell: ({ row }) => <span className="whitespace-normal">{row.original.text ?? ""}</span>,
        meta: { className: "hidden md:table-cell" },
      },
      {
        id: "suggested",
        header: t("suggestions"),
        cell: ({ row }) =>
          row.original.suggested.length > 0 && (
            <Badge variant="secondary">{t("suggestionCount", { count: row.original.suggested.length })}</Badge>
          ),
        meta: { className: "hidden sm:table-cell" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{t("match")}</span>,
        cell: ({ row }) => (
          <Button
            size="sm"
            variant={row.original.suggested.length > 0 ? "default" : "outline"}
            onClick={() => setMatching(row.original.id)}
            aria-label={t("matchFor", { amount: formatAmount(row.original.amount) ?? "" })}
          >
            <Link2 />
            <span className="hidden sm:inline">{t("match")}</span>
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
        filtered={query.trim() !== ""}
        initialSorting={[{ id: "bookedOn", desc: false }]}
        initialPageSize={10}
        empty={
          <DataEmpty
            title={t("noTransactions")}
            description={null}
          />
        }
      >
        <TableSearch
          value={query}
          onChange={setQuery}
          placeholder={t("searchTransactions")}
        />
      </DataTable>
      <Dialog
        open={shown !== null}
        onOpenChange={(open) => !open && setMatching(null)}
      >
        <DialogContent className="sm:max-w-xl">
          {shown && (
            <>
              <DialogHeader>
                <DialogTitle>{t("matchTitle", { amount: formatAmount(shown.amount) ?? "" })}</DialogTitle>
                <DialogDescription>
                  {[formatDate(shown.bookedOn), shown.payer, shown.text].filter(Boolean).join(" · ")}
                </DialogDescription>
              </DialogHeader>
              <TransactionForm
                key={shown.id}
                id={shown.id}
                options={options}
                suggested={shown.suggested}
                preselect={!shown.releasedAt}
                onDone={() => setMatching(null)}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Payments the members say they have made that no transaction has been matched to yet, oldest first. */
export function ReportedTable({ rows }: { rows: ReportedRow[] }) {
  const t = useTranslations("Bank");
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => rows.filter((row) => matchesWords(query, row.reference, row.name, row.paidBy)),
    [rows, query]
  );
  const columns = useMemo(
    (): DataTableColumnDef<ReportedRow>[] => [
      {
        accessorKey: "reference",
        header: t("reference"),
        cell: ({ row }) => <span className="font-mono">{row.original.reference}</span>,
      },
      {
        accessorKey: "name",
        sortFn: "alphanumeric",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("member")}
          />
        ),
        cell: ({ row }) => (
          <div className="flex min-w-32 flex-col whitespace-normal">
            {row.original.name}
            {row.original.paidBy && row.original.paidBy !== row.original.name && (
              <span className="text-muted-foreground text-xs">{t("paidBy", { name: row.original.paidBy })}</span>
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
            title={t("amount")}
          />
        ),
        cell: ({ row }) => <span className="tabular-nums">{formatAmount(row.original.amount)}</span>,
      },
      {
        id: "reportedAt",
        accessorFn: (row) => row.reportedAt ?? "",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("reportedOn")}
          />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums">{formatDate(row.original.reportedAt)}</span>
        ),
        meta: { className: "hidden sm:table-cell" },
      },
    ],
    [t]
  );

  return (
    <DataTable
      columns={columns}
      data={filtered}
      filtered={query.trim() !== ""}
      initialSorting={[{ id: "reportedAt", desc: false }]}
      initialPageSize={10}
      empty={
        <DataEmpty
          title={t("none")}
          description={null}
        />
      }
    >
      <TableSearch
        value={query}
        onChange={setQuery}
        placeholder={t("searchReported")}
      />
    </DataTable>
  );
}
