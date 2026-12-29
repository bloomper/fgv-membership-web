"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Checklist, type ChecklistOption } from "@/components/checklist.client";
import { ConfirmButton } from "@bloomper/fgv-web-ui/shell/confirm-button";
import { FormError } from "@/components/form-error";
import { dismissTransactionAction, matchTransactionAction } from "@/app/(app)/treasurer/actions.server";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { type MatchValues, matchSchema } from "@/lib/bank/schema";

/**
 * Pick the request or requests the money was for; suggested ones are marked, and a single suggestion is ticked,
 * unless the transaction was matched before and that was undone: the suggestion may be the mistake.
 */
export function TransactionForm({
  id,
  options,
  suggested,
  preselect = true,
  onDone,
}: {
  id: string;
  options: ChecklistOption[];
  suggested: { id: string; why: string }[];
  preselect?: boolean;
  onDone?: () => void;
}) {
  const t = useTranslations("Bank");
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const form = useForm<MatchValues>({
    resolver: zodResolver(matchSchema),
    defaultValues: { requestIds: preselect && suggested.length === 1 ? [suggested[0].id] : [] },
  });
  const marked = options
    .map((option) => ({
      ...option,
      hint: suggested.find((s) => s.id === option.id)
        ? suggested.find((s) => s.id === option.id)!.why === "REFERENCE"
          ? t("mistypedReference")
          : t("suggestion")
        : undefined,
    }))
    .sort((a, b) => Number(Boolean(b.hint)) - Number(Boolean(a.hint)));

  return (
    <form
      className="space-y-3"
      onSubmit={form.handleSubmit((values) =>
        startTransition(async () => {
          if (feedback(await matchTransactionAction(id, values), t("matched"))) {
            onDone?.();
          }
        })
      )}
    >
      <Controller
        control={form.control}
        name="requestIds"
        render={({ field }) => (
          <Checklist
            legend={t("pickRequests")}
            options={marked}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <FormError message={form.formState.errors.requestIds?.message} />
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={pending}
        >
          {t("match")}
        </Button>
        <ConfirmButton
          label={t("dismiss")}
          title={t("confirmDismiss")}
          variant="outline"
          onConfirm={async () => {
            if (feedback(await dismissTransactionAction(id), t("dismissed"))) {
              onDone?.();
            }
          }}
        />
      </div>
    </form>
  );
}
