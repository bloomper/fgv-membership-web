"use client";

import { useId, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Input } from "@bloomper/fgv-web-ui/ui/input";
import { Label } from "@bloomper/fgv-web-ui/ui/label";
import { NativeSelect, NativeSelectOption } from "@bloomper/fgv-web-ui/ui/native-select";
import { FormError } from "@/components/form-error";
import { YearSelect, yearRange } from "@/components/year-select.client";
import { saveFeeAction } from "@/app/(app)/admin/fees/actions.server";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { FEE_KINDS, type FeeValues, feeSchema } from "@/lib/fees/schema";

export type FeeRow = {
  id: string;
  year: number | null;
  kind: FeeValues["kind"];
  nameSv: string;
  nameEn: string;
  amount: number;
  retired: boolean;
};

/**
 * A fee level; with no fee given, a new one, for `defaultYear`. The year is picked from a list; a life fee may leave it
 * empty to be offered from the start.
 */
export function FeeForm({
  fee,
  defaultYear,
  thisYear,
  onSaved,
}: {
  fee: FeeRow | null;
  defaultYear: number;
  thisYear: number;
  onSaved?: () => void;
}) {
  const t = useTranslations("Fees");
  const id = useId();
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const form = useForm<FeeValues>({
    resolver: zodResolver(feeSchema),
    defaultValues: fee
      ? { kind: fee.kind, year: fee.year, nameSv: fee.nameSv, nameEn: fee.nameEn, amount: fee.amount }
      : { kind: "STANDARD", year: defaultYear, nameSv: "", nameEn: "", amount: undefined },
  });
  const { errors } = form.formState;
  const kind = useWatch({ control: form.control, name: "kind" });

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={form.handleSubmit((values) =>
        startTransition(async () => {
          const result = await saveFeeAction(fee?.id ?? null, values);

          if (feedback(result, t("saved"))) {
            onSaved?.();
          }
        })
      )}
    >
      <div className="space-y-2">
        <Label htmlFor={`${id}-kind`}>{t("kind")}</Label>
        <NativeSelect
          id={`${id}-kind`}
          className="w-full"
          {...form.register("kind")}
        >
          {FEE_KINDS.map((option) => (
            <NativeSelectOption
              key={option}
              value={option}
            >
              {t(`kinds.${option}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-year`}>{kind === "LIFETIME" ? t("firstYear") : t("year")}</Label>
        <Controller
          control={form.control}
          name="year"
          render={({ field }) => (
            <YearSelect
              id={`${id}-year`}
              className="w-full"
              value={field.value}
              onChange={field.onChange}
              years={yearRange(thisYear - 2, thisYear + 3)}
              emptyLabel={kind === "LIFETIME" ? t("fromStart") : undefined}
            />
          )}
        />
        <FormError message={errors.year?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-sv`}>{t("nameSv")}</Label>
        <Input
          id={`${id}-sv`}
          maxLength={100}
          {...form.register("nameSv")}
        />
        <FormError message={errors.nameSv?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-en`}>{t("nameEn")}</Label>
        <Input
          id={`${id}-en`}
          maxLength={100}
          {...form.register("nameEn")}
        />
        <FormError message={errors.nameEn?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-amount`}>{t("amount")}</Label>
        <Input
          id={`${id}-amount`}
          type="number"
          inputMode="numeric"
          min={0}
          {...form.register("amount", { valueAsNumber: true })}
        />
        <FormError message={errors.amount?.message} />
      </div>
      <div className="flex items-end justify-end sm:col-span-2">
        <Button
          type="submit"
          disabled={pending}
        >
          {t("save")}
        </Button>
      </div>
    </form>
  );
}
