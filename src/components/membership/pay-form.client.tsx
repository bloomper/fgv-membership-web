"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Label } from "@bloomper/fgv-web-ui/ui/label";
import { Separator } from "@bloomper/fgv-web-ui/ui/separator";
import { Textarea } from "@bloomper/fgv-web-ui/ui/textarea";
import { FormError } from "@/components/form-error";
import { requestPaymentAction } from "@/app/(app)/membership/actions.server";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { MAX_FAMILY_NOTE } from "@/lib/membership/schema";
import { formatAmount } from "@/utils/format";
import { cn } from "@bloomper/fgv-web-ui/utils";

export type FeeChoice = { id: string; name: string; kind: string; amount: number };

const KIND_HINTS = ["STANDARD", "FAMILY", "SUPPORT", "LIFETIME"] as const;

/** A choice drawn as a card: the whole card is the radio button's label. */
function ChoiceCard({
  name,
  value,
  checked,
  onChange,
  title,
  hint,
  amount,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  hint?: string;
  amount?: number;
}) {
  return (
    <label
      className={cn(
        "hover:bg-accent/50 has-focus-visible:ring-ring/50 flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border p-4 transition-colors has-focus-visible:ring-[3px]",
        checked && "border-primary bg-primary/5 hover:bg-primary/5"
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="accent-primary size-4 shrink-0"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium">{title}</span>
        {hint && <span className="text-muted-foreground text-sm">{hint}</span>}
      </span>
      {amount !== undefined && (
        <span className="font-semibold whitespace-nowrap tabular-nums">{formatAmount(amount)}</span>
      )}
    </label>
  );
}

/**
 * Pick the year (when more than one can be paid for) and then the kind of membership: standard, support or family for
 * that year, or life. One request pays for one choice.
 */
export function PayForm({
  years,
  lifetime,
  thisYear,
  lifetimeStart = thisYear,
}: {
  years: { year: number; fees: FeeChoice[] }[];
  lifetime: FeeChoice | null;
  thisYear: number;
  /** The first year a life membership would count for: later than this year when this year is paid already. */
  lifetimeStart?: number;
}) {
  const t = useTranslations("Pay");
  const id = useId();
  const router = useRouter();
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const [year, setYear] = useState<number | null>(years[0]?.year ?? null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [familyNote, setFamilyNote] = useState("");
  const [missing, setMissing] = useState(false);
  const forYear = years.find((candidate) => candidate.year === year)?.fees ?? [];
  const options = [...forYear, ...(lifetime ? [lifetime] : [])];
  const picked = options.find((option) => option.id === chosen) ?? null;
  const hint = (kind: string) =>
    (KIND_HINTS as readonly string[]).includes(kind)
      ? t(`kindHints.${kind as (typeof KIND_HINTS)[number]}`, { year: kind === "LIFETIME" ? lifetimeStart : thisYear })
      : undefined;

  return (
    <form
      className="flex max-w-2xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!picked) {
          setMissing(true);
          return;
        }
        startTransition(async () => {
          const result = await requestPaymentAction({
            feeLevelIds: [picked.id],
            familyNote: picked.kind === "FAMILY" ? familyNote : "",
          });

          if (feedback(result) && result.data) {
            router.push(`/membership/pay/${result.data}`);
          }
        });
      }}
    >
      {years.length > 1 && (
        <fieldset className="space-y-2">
          <legend className="mb-2 font-semibold">{t("yearQuestion")}</legend>
          <div className="flex flex-wrap gap-2">
            {years.map((candidate) => (
              <label
                key={candidate.year}
                className={cn(
                  "has-focus-visible:ring-ring/50 hover:bg-accent/50 flex h-9 cursor-pointer items-center rounded-md border px-4 text-sm font-medium tabular-nums transition-colors has-focus-visible:ring-[3px]",
                  year === candidate.year && "border-primary bg-primary text-primary-foreground hover:bg-primary"
                )}
              >
                <input
                  type="radio"
                  name={`${id}-year`}
                  value={candidate.year}
                  checked={year === candidate.year}
                  onChange={() => {
                    setYear(candidate.year);
                    // A yearly fee belongs to its year; the life fee stays chosen
                    setChosen((current) => (current === lifetime?.id ? current : null));
                  }}
                  className="sr-only"
                />
                {candidate.year}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">
          {forYear.length > 0 ? t("kindQuestion", { year: year ?? thisYear }) : t("kindQuestionLifetime")}
        </legend>
        <div className="grid gap-2">
          {forYear.map((option) => (
            <ChoiceCard
              key={option.id}
              name={`${id}-fee`}
              value={option.id}
              checked={chosen === option.id}
              onChange={() => {
                setChosen(option.id);
                setMissing(false);
              }}
              title={option.name}
              hint={hint(option.kind)}
              amount={option.amount}
            />
          ))}
          {lifetime && (
            <ChoiceCard
              name={`${id}-fee`}
              value={lifetime.id}
              checked={chosen === lifetime.id}
              onChange={() => {
                setChosen(lifetime.id);
                setMissing(false);
              }}
              title={lifetime.name}
              hint={hint("LIFETIME")}
              amount={lifetime.amount}
            />
          )}
        </div>
        <FormError message={missing ? "membershipRequired" : undefined} />
      </fieldset>

      {picked?.kind === "FAMILY" && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-family`}>{t("familyNote")}</Label>
          <Textarea
            id={`${id}-family`}
            rows={3}
            maxLength={MAX_FAMILY_NOTE}
            placeholder={t("familyHint")}
            value={familyNote}
            onChange={(event) => setFamilyNote(event.target.value)}
          />
        </div>
      )}

      <Separator />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-lg font-semibold">
          {t("total")}: <span className="tabular-nums">{formatAmount(picked?.amount ?? 0)}</span>
        </p>
        <Button
          type="submit"
          disabled={pending}
          className="w-full sm:w-auto"
        >
          {t("submit")}
        </Button>
      </div>
    </form>
  );
}
