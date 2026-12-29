"use client";

import { useId, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Input } from "@bloomper/fgv-web-ui/ui/input";
import { Label } from "@bloomper/fgv-web-ui/ui/label";
import { Checklist, type ChecklistOption } from "@/components/checklist.client";
import { DateInput } from "@/components/date-input.client";
import { FormError } from "@/components/form-error";
import { recordRefundAction } from "@/app/(app)/treasurer/actions.server";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { MAX_NOTE } from "@/lib/members/schema";
import { type RefundValues, refundSchema } from "@/lib/payments/schema";

/**
 * Money was paid back: when, how much, why, and which memberships end with it. Nothing is left of the payment when all of
 * it goes back, so then every membership ends and there is nothing to choose.
 */
export function RefundForm({
  requestId,
  left,
  today,
  memberships,
  onDone,
}: {
  requestId: string;
  /** What has been paid and not refunded, in whole kronor */
  left: number;
  today: string;
  /** The memberships that count and could end */
  memberships: ChecklistOption[];
  onDone?: () => void;
}) {
  const t = useTranslations("Treasurer");
  const id = useId();
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const form = useForm<RefundValues>({
    resolver: zodResolver(refundSchema(left)),
    defaultValues: { refundedOn: today, amount: left, membershipIds: [], note: "" },
  });
  const { errors } = form.formState;
  const everything = useWatch({ control: form.control, name: "amount" }) === left;

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={form.handleSubmit((values) =>
        startTransition(async () => {
          const input = everything ? { ...values, membershipIds: [] } : values;

          if (feedback(await recordRefundAction(requestId, input), t("refundDone"))) {
            onDone?.();
          }
        })
      )}
    >
      <div className="space-y-2">
        <Label htmlFor={`${id}-date`}>{t("date")}</Label>
        <DateInput
          id={`${id}-date`}
          {...form.register("refundedOn")}
        />
        <FormError message={errors.refundedOn?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-amount`}>{t("refundAmount")}</Label>
        <Input
          id={`${id}-amount`}
          type="number"
          inputMode="numeric"
          min={1}
          aria-describedby={`${id}-left`}
          {...form.register("amount", { valueAsNumber: true })}
        />
        <p
          id={`${id}-left`}
          className="text-muted-foreground text-xs"
        >
          {t("refundLeft", { left })}
        </p>
        <FormError message={errors.amount?.message} />
      </div>
      {memberships.length > 0 && (
        <div className="space-y-1 sm:col-span-2">
          {everything ? (
            <p className="text-sm">{t("refundAll")}</p>
          ) : (
            <>
              <Controller
                control={form.control}
                name="membershipIds"
                render={({ field }) => (
                  <Checklist
                    legend={t("refundEnds")}
                    options={memberships}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              <p className="text-muted-foreground text-xs">{t("refundEndsHint")}</p>
            </>
          )}
        </div>
      )}
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor={`${id}-note`}>{t("refundNote")}</Label>
        <Input
          id={`${id}-note`}
          maxLength={MAX_NOTE}
          {...form.register("note")}
        />
        <FormError message={errors.note?.message} />
      </div>
      <div className="flex justify-end sm:col-span-2">
        <Button
          type="submit"
          disabled={pending}
        >
          {t("refundSubmit")}
        </Button>
      </div>
    </form>
  );
}
