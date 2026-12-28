"use client";

import { type ReactNode, useId, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Controller, type Control, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Checkbox } from "@bloomper/fgv-web-ui/ui/checkbox";
import { Input } from "@bloomper/fgv-web-ui/ui/input";
import { Label } from "@bloomper/fgv-web-ui/ui/label";
import { NativeSelect, NativeSelectOption } from "@bloomper/fgv-web-ui/ui/native-select";
import { Textarea } from "@bloomper/fgv-web-ui/ui/textarea";
import { DateInput } from "@/components/date-input.client";
import { FormError } from "@/components/form-error";
import { SpexareSearch } from "@/components/members/find-spexare-dialog.client";
import { approveAccountAction } from "@/app/(app)/admin/users/actions.server";
import type { FoundSpexare } from "@/app/(app)/board/actions.server";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { RECORDED_HOWS } from "@/lib/members/schema";
import { type ApproveValues, approveSchema, MAX_NOTE } from "@/lib/users/schema";
import { formatAmount } from "@/utils/format";
import { cn } from "@bloomper/fgv-web-ui/utils";

export type ApprovalFee = {
  id: string;
  name: string;
  kind: string;
  year: number | null;
  lifetime: boolean;
  amount: number;
};

/** A spexare pays standard or life fees; someone who is not a spexare is a support member (spec 4.2). */
function feesFor(fees: ApprovalFee[], spexare: ApproveValues["spexare"]) {
  return fees.filter((fee) =>
    spexare === "NONE" ? fee.kind === "SUPPORT" : fee.kind === "STANDARD" || fee.kind === "LIFETIME"
  );
}

function Choice<V extends string>({
  control,
  name,
  value,
  label,
  hint,
  children,
}: {
  control: Control<ApproveValues>;
  name: "spexare" | "membership";
  value: V;
  label: string;
  hint?: string;
  children?: ReactNode;
}) {
  const id = useId();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div
          className={cn(
            "space-y-3 rounded-md border px-3 py-2 text-sm",
            field.value === value && "border-primary bg-primary/5"
          )}
        >
          <label
            htmlFor={id}
            className="flex min-h-9 cursor-pointer items-center gap-3"
          >
            <input
              id={id}
              type="radio"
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
          {field.value === value && children}
        </div>
      )}
    />
  );
}

/**
 * Approves a new account (spec 5.12): link it to a spexare, then decide about a membership. The access comes from the
 * membership, at once when it is granted or paid, or when the payment request is paid.
 */
export function ApproveForm({ userId, fees, today }: { userId: string; fees: ApprovalFee[]; today: string }) {
  const t = useTranslations("Approve");
  const tm = useTranslations("Members");
  const id = useId();
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const [picked, setPicked] = useState<FoundSpexare | null>(null);
  const form = useForm<ApproveValues>({
    resolver: zodResolver(approveSchema),
    defaultValues: {
      spexare: "NEW",
      spexareId: "",
      membership: "REQUEST",
      feeLevelId: "",
      paidOn: today,
      amount: "",
      how: "SWISH",
      note: "",
      notifyUser: true,
    },
  });
  const { errors } = form.formState;
  const spexare = useWatch({ control: form.control, name: "spexare" });
  const membership = useWatch({ control: form.control, name: "membership" });
  const offered = feesFor(fees, spexare);
  const feeLabel = (fee: ApprovalFee) =>
    `${fee.lifetime ? t("lifetime") : fee.year} · ${fee.name} · ${formatAmount(fee.amount)}`;

  return (
    <form
      className="max-w-2xl space-y-6"
      onSubmit={form.handleSubmit((values) =>
        startTransition(async () => {
          const result = await approveAccountAction(userId, values);

          feedback(result, result.ok && result.data.waiting ? t("approvedWaiting") : t("approved"));
        })
      )}
    >
      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">{t("spexare")}</legend>
        <Choice
          control={form.control}
          name="spexare"
          value="NEW"
          label={t("spexareNew")}
          hint={t("spexareNewHint")}
        />
        <Choice
          control={form.control}
          name="spexare"
          value="EXISTING"
          label={t("spexareExisting")}
          hint={picked ? `${picked.name}${picked.email ? ` · ${picked.email}` : ""}` : t("spexareExistingHint")}
        >
          <SpexareSearch
            renderResult={(person) => (
              <button
                type="button"
                className="hover:bg-accent/50 flex w-full flex-col px-3 py-2 text-left"
                onClick={() => {
                  setPicked(person);
                  form.setValue("spexareId", person.id, { shouldValidate: true });
                }}
              >
                <span className="font-medium">{person.name}</span>
                {person.email && <span className="text-muted-foreground text-xs">{person.email}</span>}
              </button>
            )}
          />
          <FormError message={errors.spexareId?.message} />
        </Choice>
        <Choice
          control={form.control}
          name="spexare"
          value="NONE"
          label={t("spexareNone")}
          hint={t("spexareNoneHint")}
        />
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">{t("membership")}</legend>
        <Choice
          control={form.control}
          name="membership"
          value="REQUEST"
          label={t("membershipRequest")}
          hint={t("membershipRequestHint")}
        />
        <Choice
          control={form.control}
          name="membership"
          value="WAIVE"
          label={t("membershipWaive")}
          hint={t("membershipWaiveHint")}
        />
        <Choice
          control={form.control}
          name="membership"
          value="PAID"
          label={t("membershipPaid")}
          hint={t("membershipPaidHint")}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor={`${id}-date`}>{t("paidOn")}</Label>
              <DateInput
                id={`${id}-date`}
                {...form.register("paidOn")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${id}-amount`}>{t("amount")}</Label>
              <Input
                id={`${id}-amount`}
                inputMode="numeric"
                placeholder={t("amountDefault")}
                {...form.register("amount")}
              />
              <FormError message={errors.amount?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${id}-how`}>{t("how")}</Label>
              <NativeSelect
                id={`${id}-how`}
                className="w-full"
                {...form.register("how")}
              >
                {RECORDED_HOWS.map((how) => (
                  <NativeSelectOption
                    key={how}
                    value={how}
                  >
                    {tm(`hows.${how}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>
        </Choice>
        <Choice
          control={form.control}
          name="membership"
          value="NONE"
          label={t("membershipNone")}
          hint={t("membershipNoneHint")}
        />
      </fieldset>

      {membership !== "NONE" && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-fee`}>{spexare === "NONE" ? t("feeSupport") : t("fee")}</Label>
          {offered.length > 0 ? (
            <NativeSelect
              id={`${id}-fee`}
              className="w-full"
              {...form.register("feeLevelId")}
            >
              <NativeSelectOption value="">{t("pickFee")}</NativeSelectOption>
              {offered.map((fee) => (
                <NativeSelectOption
                  key={fee.id}
                  value={fee.id}
                >
                  {feeLabel(fee)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          ) : (
            <p className="text-muted-foreground text-sm">{spexare === "NONE" ? t("noSupportFee") : t("noFee")}</p>
          )}
          <FormError message={errors.feeLevelId?.message} />
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor={`${id}-note`}>
          {membership === "NONE" ? t("noteExempt") : membership === "WAIVE" ? t("noteWaiver") : t("note")}
        </Label>
        <Textarea
          id={`${id}-note`}
          rows={2}
          maxLength={MAX_NOTE}
          {...form.register("note")}
        />
        <FormError message={errors.note?.message} />
      </div>

      {membership !== "NONE" && (
        <div className="flex min-h-9 items-center gap-2">
          <Controller
            control={form.control}
            name="notifyUser"
            render={({ field }) => (
              <Checkbox
                id={`${id}-notify`}
                checked={field.value}
                onCheckedChange={(value) => field.onChange(value === true)}
              />
            )}
          />
          <Label
            htmlFor={`${id}-notify`}
            className="text-sm"
          >
            {t("notify")}
          </Label>
        </div>
      )}

      <Button
        type="submit"
        disabled={pending}
      >
        {t("submit")}
      </Button>
    </form>
  );
}
