"use client";

import { useId, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Label } from "@bloomper/fgv-web-ui/ui/label";
import { Separator } from "@bloomper/fgv-web-ui/ui/separator";
import { Textarea } from "@bloomper/fgv-web-ui/ui/textarea";
import { ConfirmButton } from "@bloomper/fgv-web-ui/shell/confirm-button";
import { FormError } from "@/components/form-error";
import { SpexareSearch } from "@/components/members/find-spexare-dialog.client";
import { acceptApplicationAction, rejectApplicationAction } from "@/app/(app)/board/applications/actions.server";
import type { FoundSpexare } from "@/app/(app)/board/actions.server";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import {
  type AcceptValues,
  acceptSchema,
  MAX_DECISION_MESSAGE,
  type RejectApplicationValues,
  rejectApplicationSchema,
} from "@/lib/applications/schema";
import { cn } from "@bloomper/fgv-web-ui/utils";

/**
 * Accept with a spexare found in the register (or a new one made from the account), or reject with a message. `onDone`
 * is called once the decision is made.
 */
export function DecisionForms({ id, onDone }: { id: string; onDone?: () => void }) {
  const t = useTranslations("Applications");
  const formId = useId();
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const [picked, setPicked] = useState<FoundSpexare | null>(null);
  const accept = useForm<AcceptValues>({ resolver: zodResolver(acceptSchema), defaultValues: { spexareId: "" } });
  const reject = useForm<RejectApplicationValues>({
    resolver: zodResolver(rejectApplicationSchema),
    defaultValues: { message: "" },
  });
  const option = (value: string, label: string, hint?: string | null) => (
    <Controller
      control={accept.control}
      name="spexareId"
      render={({ field }) => (
        <label
          className={cn(
            "hover:bg-accent/50 flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm",
            field.value === value && "border-primary bg-primary/5"
          )}
        >
          <input
            type="radio"
            name={`${formId}-spexare`}
            value={value}
            checked={field.value === value}
            onChange={() => field.onChange(value)}
            className="accent-primary size-4"
          />
          <span className="flex min-w-0 flex-col">
            <span className="font-medium">{label}</span>
            {hint && <span className="text-muted-foreground text-xs">{hint}</span>}
          </span>
        </label>
      )}
    />
  );

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="font-semibold">{t("pick")}</h3>
        <p className="text-muted-foreground text-sm">{t("pickHint")}</p>
        <SpexareSearch
          renderResult={(person) => (
            <button
              type="button"
              className="hover:bg-accent/50 flex w-full flex-col px-3 py-2 text-left"
              onClick={() => {
                setPicked(person);
                accept.setValue("spexareId", person.id);
              }}
            >
              <span className="font-medium">{person.name}</span>
              {person.email && <span className="text-muted-foreground text-xs">{person.email}</span>}
            </button>
          )}
        />
        <form
          className="space-y-3"
          onSubmit={accept.handleSubmit((values) =>
            startTransition(async () => {
              if (feedback(await acceptApplicationAction(id, values), t("accepted"))) {
                onDone?.();
              }
            })
          )}
        >
          <fieldset className="space-y-2">
            <legend className="sr-only">{t("pick")}</legend>
            {picked && option(picked.id, picked.name, picked.email)}
            {option("", t("createNew"), t("createNewHint"))}
          </fieldset>
          <Button
            type="submit"
            disabled={pending}
          >
            {t("accept")}
          </Button>
        </form>
      </section>
      <Separator />
      <form
        className="space-y-3"
        onSubmit={(event) => event.preventDefault()}
      >
        <h3 className="font-semibold">{t("reject")}</h3>
        <div className="space-y-2">
          <Label htmlFor={`${formId}-message`}>{t("message")}</Label>
          <Textarea
            id={`${formId}-message`}
            rows={3}
            maxLength={MAX_DECISION_MESSAGE}
            {...reject.register("message")}
          />
          <FormError message={reject.formState.errors.message?.message} />
        </div>
        <ConfirmButton
          label={t("reject")}
          title={t("confirmReject")}
          variant="outline"
          onConfirm={async () => {
            if (
              (await reject.trigger()) &&
              feedback(await rejectApplicationAction(id, reject.getValues()), t("rejected"))
            ) {
              onDone?.();
            }
          }}
        />
      </form>
    </div>
  );
}
