"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@bloomper/fgv-web-ui/ui/sheet";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { DecisionForms } from "@/components/applications/decision-forms.client";
import { DataTable, type DataTableColumnDef, SortableHeader } from "@/components/data-table.client";
import { matchesWords, TableSearch } from "@/components/table-search.client";
import { formatDate } from "@/utils/format";

export type ApplicationRow = { id: string; name: string; email: string | null; text: string; createdAt: string };

/**
 * The applications that wait, one line each, oldest first; a line opens the application in a side sheet with the whole
 * text and the decision, as the other FGV applications open a record.
 */
export function ApplicationsTable({ applications }: { applications: ApplicationRow[] }) {
  const t = useTranslations("Applications");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = applications.find((application) => application.id === openId) ?? null;
  const filtered = useMemo(
    () =>
      applications.filter((application) => matchesWords(query, application.name, application.email, application.text)),
    [applications, query]
  );
  const columns = useMemo(
    (): DataTableColumnDef<ApplicationRow>[] => [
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
        cell: ({ row }) => (
          <div className="flex min-w-36 flex-col">
            <span className="font-medium">{row.original.name}</span>
            {row.original.email && <span className="text-muted-foreground text-xs">{row.original.email}</span>}
          </div>
        ),
      },
      {
        accessorKey: "text",
        header: t("text"),
        cell: ({ row }) => (
          <span className="text-muted-foreground line-clamp-1 max-w-md whitespace-normal">{row.original.text}</span>
        ),
        meta: { className: "hidden md:table-cell" },
      },
      {
        accessorKey: "createdAt",
        header: ({ column }) => (
          <SortableHeader
            column={column}
            sorted={column.getIsSorted()}
            title={t("received")}
          />
        ),
        cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatDate(row.original.createdAt)}</span>,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{t("open")}</span>,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            aria-label={t("openApplication", { name: row.original.name })}
            onClick={() => setOpenId(row.original.id)}
          >
            <span className="hidden sm:inline">{t("open")}</span>
            <ChevronRight />
          </Button>
        ),
        meta: { className: "w-24 text-right" },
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
        initialSorting={[{ id: "createdAt", desc: false }]}
        onRowClick={(row) => setOpenId(row.id)}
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
          placeholder={t("searchPlaceholder")}
        />
      </DataTable>
      <Sheet
        open={open !== null}
        onOpenChange={(next) => !next && setOpenId(null)}
      >
        {open && (
          <SheetContent className="flex h-full w-full flex-col gap-0 p-0 sm:max-w-[600px]">
            <SheetHeader className="shrink-0 p-6 pb-4">
              <SheetTitle>{open.name}</SheetTitle>
              <SheetDescription>
                {[open.email, t("receivedOn", { date: formatDate(open.createdAt) ?? "" })].filter(Boolean).join(" · ")}
              </SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto border-t px-6 py-6">
              <section className="space-y-2">
                <h3 className="font-semibold">{t("text")}</h3>
                <p className="bg-muted/40 rounded-md border p-3 text-sm whitespace-pre-wrap">{open.text}</p>
              </section>
              <DecisionForms
                key={open.id}
                id={open.id}
                onDone={() => setOpenId(null)}
              />
            </div>
          </SheetContent>
        )}
      </Sheet>
    </>
  );
}
