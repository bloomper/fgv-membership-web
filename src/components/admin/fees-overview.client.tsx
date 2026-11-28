"use client";

import { type ReactNode, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, Copy, MoreHorizontal, Pencil, Plus, RotateCcw, Archive } from "lucide-react";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@bloomper/fgv-web-ui/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@bloomper/fgv-web-ui/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@bloomper/fgv-web-ui/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@bloomper/fgv-web-ui/ui/table";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { copyFeesAction, retireFeeAction } from "@/app/(app)/admin/fees/actions.server";
import { FeeForm, type FeeRow } from "@/components/admin/fee-form.client";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { formatAmount } from "@/utils/format";
import { cn } from "@/utils/utils";

const KIND_ORDER = ["STANDARD", "SUPPORT", "FAMILY", "LIFETIME"];

type Editing = { fee: FeeRow | null; year: number };

function FeeTable({ fees, onEdit }: { fees: FeeRow[]; onEdit: (fee: FeeRow) => void }) {
  const t = useTranslations("Fees");
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const sorted = [...fees].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-40">{t("kind")}</TableHead>
            <TableHead>{t("name")}</TableHead>
            <TableHead className="w-28 text-right">{t("amountShort")}</TableHead>
            <TableHead className="w-12">
              <span className="sr-only">{t("actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((fee) => (
            <TableRow
              key={fee.id}
              className={cn(fee.retired && "text-muted-foreground")}
            >
              <TableCell className="h-12">
                <div className="flex flex-wrap items-center gap-2">
                  {t(`kinds.${fee.kind}`)}
                  {fee.retired && <Badge variant="outline">{t("retired")}</Badge>}
                </div>
              </TableCell>
              <TableCell className="min-w-40 whitespace-normal">
                <div className="font-medium">{fee.nameSv}</div>
                <div className="text-muted-foreground text-xs">{fee.nameEn}</div>
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatAmount(fee.amount)}</TableCell>
              <TableCell className="text-right">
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
                    <DropdownMenuItem onClick={() => onEdit(fee)}>
                      <Pencil />
                      {t("edit")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        startTransition(async () => {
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
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function YearSection({
  title,
  fees,
  badge,
  action,
  onEdit,
}: {
  title: string;
  fees: FeeRow[];
  badge?: ReactNode;
  action?: ReactNode;
  onEdit: (fee: FeeRow) => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold tabular-nums">{title}</h2>
          {badge}
        </div>
        {action}
      </div>
      <FeeTable
        fees={fees}
        onEdit={onEdit}
      />
    </section>
  );
}

/**
 * The fees by year, newest first, with the life fee on its own. Years whose fees are all retired are folded away. A
 * year's fees can be copied to the next year, and a fee is added or changed in a dialog.
 */
export function FeesOverview({ fees, thisYear }: { fees: FeeRow[]; thisYear: number }) {
  const t = useTranslations("Fees");
  const feedback = useActionFeedback();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [copying, startCopy] = useTransition();
  const lifetime = fees.filter((fee) => fee.kind === "LIFETIME" || fee.year === null);
  const yearly = fees.filter((fee) => !lifetime.includes(fee));
  const years = [...new Set(yearly.map((fee) => fee.year as number))].sort((a, b) => b - a);
  const forYear = (year: number) => yearly.filter((fee) => fee.year === year);
  const active = years.filter((year) => forYear(year).some((fee) => !fee.retired));
  const older = years.filter((year) => !active.includes(year));
  const latest = years[0];
  // A new fee is most often for the year after the latest one
  const nextYear = Math.max(thisYear, (latest ?? thisYear - 1) + 1);
  const edit = (fee: FeeRow) => setEditing({ fee, year: fee.year ?? thisYear });
  const section = (year: number) => (
    <YearSection
      key={year}
      title={String(year)}
      fees={forYear(year)}
      onEdit={edit}
      badge={
        year === thisYear ? (
          <Badge>{t("current")}</Badge>
        ) : year > thisYear ? (
          <Badge variant="secondary">{t("upcoming")}</Badge>
        ) : forYear(year).every((fee) => fee.retired) ? (
          <Badge variant="outline">{t("retired")}</Badge>
        ) : undefined
      }
      action={
        year === latest && (
          <Button
            variant="outline"
            size="sm"
            disabled={copying}
            onClick={() =>
              startCopy(async () => {
                const result = await copyFeesAction(year);

                feedback(result, result.ok ? t("copied", { count: result.data, year: year + 1 }) : undefined);
              })
            }
          >
            <Copy />
            {t("copyTo", { year: year + 1 })}
          </Button>
        )
      }
    />
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setEditing({ fee: null, year: nextYear })}>
          <Plus />
          {t("add")}
        </Button>
      </div>
      {fees.length === 0 && <DataEmpty description={t("noneYet")} />}
      {lifetime.length > 0 && (
        <YearSection
          title={t("lifetimeTitle")}
          fees={lifetime}
          onEdit={edit}
        />
      )}
      {active.map(section)}
      {older.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger
            render={
              <Button
                variant="ghost"
                className="group -ml-3"
              />
            }
          >
            <ChevronDown className="transition-transform group-data-[panel-open]:rotate-180" />
            {t("olderYears", { count: older.length })}
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-4 flex flex-col gap-8">{older.map(section)}</CollapsibleContent>
        </Collapsible>
      )}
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
