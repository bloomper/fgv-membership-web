"use client";

import { useId, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Input } from "@bloomper/fgv-web-ui/ui/input";
import { Label } from "@bloomper/fgv-web-ui/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@bloomper/fgv-web-ui/ui/select";
import { Textarea } from "@bloomper/fgv-web-ui/ui/textarea";
import { ConfirmButton } from "@bloomper/fgv-web-ui/shell/confirm-button";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { DataTable, type DataTableColumnDef, SortableHeader } from "@/components/data-table.client";
import { FormError } from "@/components/form-error";
import { matchesWords, TableSearch } from "@/components/table-search.client";
import { YearSelect } from "@/components/year-select.client";
import { sendRenewalsAction } from "@/app/(app)/board/actions.server";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { MAX_RENEWAL_MESSAGE, MAX_RENEWAL_SUBJECT, type RenewalValues, renewalSchema } from "@/lib/members/schema";

/** The year and the fee the reminder is for; a change shows who would get it then. */
export function RenewalChoice({
  year,
  years,
  feeId,
  fees,
}: {
  year: number;
  years: number[];
  feeId: string | null;
  fees: { id: string; label: string }[];
}) {
  const t = useTranslations("Renewals");
  const id = useId();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-2">
        <Label htmlFor={`${id}-year`}>{t("year")}</Label>
        <YearSelect
          id={`${id}-year`}
          value={year}
          years={years}
          onChange={(next) => next !== null && router.push(`${pathname}?year=${next}`)}
        />
      </div>
      {feeId && fees.length > 1 && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-fee`}>{t("fee")}</Label>
          <Select
            items={fees.map((fee) => ({ value: fee.id, label: fee.label }))}
            value={feeId}
            onValueChange={(next) => next && router.push(`${pathname}?year=${year}&fee=${next}`)}
          >
            <SelectTrigger
              id={`${id}-fee`}
              className="min-w-56"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {fees.map((fee) => (
                <SelectItem
                  key={fee.id}
                  value={fee.id}
                >
                  {fee.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}

export type Recipient = { id: string; name: string; hasEmail: boolean };

/** Who would get the reminder, searchable and in pages, since it can be many. */
export function RecipientsTable({ recipients }: { recipients: Recipient[] }) {
  const t = useTranslations("Renewals");
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => recipients.filter((recipient) => matchesWords(query, recipient.name)),
    [recipients, query]
  );
  const columns = useMemo(
    (): DataTableColumnDef<Recipient>[] => [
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
          <div className="flex flex-wrap items-center gap-2 whitespace-normal">
            {row.original.name}
            {!row.original.hasEmail && <Badge variant="outline">{t("noEmail")}</Badge>}
          </div>
        ),
      },
    ],
    [t]
  );

  return (
    <DataTable
      columns={columns}
      data={filtered}
      filtered={query.trim() !== ""}
      initialSorting={[{ id: "name", desc: false }]}
      initialPageSize={10}
      empty={
        <DataEmpty
          title={t("noRecipients")}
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
  );
}

/**
 * The reminder's subject and greeting, which the board may change, the rest of the email as it will be sent, and the
 * button that sends it to everyone, after asking.
 */
export function RenewalForm({
  year,
  feeLevelId,
  count,
  subject,
  message,
  details,
}: {
  year: number;
  feeLevelId: string;
  count: number;
  subject: string;
  message: string;
  details: string;
}) {
  const t = useTranslations("Renewals");
  const id = useId();
  const feedback = useActionFeedback();
  const [, startTransition] = useTransition();
  const form = useForm<RenewalValues>({
    resolver: zodResolver(renewalSchema),
    defaultValues: { year, feeLevelId, subject, message },
  });
  const { errors, isDirty } = form.formState;

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="space-y-2">
        <Label htmlFor={`${id}-subject`}>{t("subject")}</Label>
        <Input
          id={`${id}-subject`}
          maxLength={MAX_RENEWAL_SUBJECT}
          {...form.register("subject")}
        />
        <FormError message={errors.subject?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-message`}>{t("message")}</Label>
        <Textarea
          id={`${id}-message`}
          rows={6}
          maxLength={MAX_RENEWAL_MESSAGE}
          {...form.register("message")}
        />
        <FormError message={errors.message?.message} />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("fixedPart")}</p>
        <p className="bg-muted/40 text-muted-foreground rounded-md border p-3 text-sm whitespace-pre-wrap">{details}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <ConfirmButton
          variant="default"
          label={t("send")}
          title={t("confirm", { count })}
          onConfirm={async () => {
            if (!(await form.trigger())) {
              return;
            }
            await new Promise<void>((resolve) =>
              startTransition(async () => {
                const result = await sendRenewalsAction(form.getValues());

                if (feedback(result) && result.data) {
                  toast.success(t("done", { sent: result.data.sent, skipped: result.data.skipped }));
                }
                resolve();
              })
            );
          }}
        />
        {isDirty && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => form.reset()}
          >
            <RotateCcw />
            {t("resetText")}
          </Button>
        )}
      </div>
    </form>
  );
}
