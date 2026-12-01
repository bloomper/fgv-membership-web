"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Copy, Smartphone, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@bloomper/fgv-web-ui/ui/alert";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { formatAmount } from "@/utils/format";

function CopyRow({ label, value, shown, mono }: { label: string; value: string; shown?: string; mono?: boolean }) {
  const t = useTranslations("Pay");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(t("copied", { label }));
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="flex min-w-0 flex-col">
        <dt className="text-muted-foreground text-sm">{label}</dt>
        <dd
          className={mono ? "font-mono text-base font-semibold wrap-anywhere" : "text-base font-semibold wrap-anywhere"}
        >
          {shown ?? value}
        </dd>
      </div>
      <Button
        type="button"
        variant="outline"
        className="size-11 shrink-0"
        aria-label={t("copy", { label })}
        onClick={copy}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </div>
  );
}

/**
 * How to pay a request: Swish's QR code for paying from another device, a button that opens Swish on a phone, and the
 * number, amount and reference to copy, with the bankgiro and the bank account for a transfer. Used for a member's own
 * request and behind a personal link. When no way to pay is set up, it says so instead.
 */
export function PaymentDetails({
  amount,
  reference,
  swishNumber,
  bankgiro,
  bankAccount,
  swishLink,
  qr,
}: {
  amount: number;
  reference: string;
  swishNumber?: string | null;
  bankgiro?: string | null;
  bankAccount?: string | null;
  swishLink?: string | null;
  qr?: string | null;
}) {
  const t = useTranslations("Pay");
  const locale = useLocale();
  const ways = [
    swishNumber?.trim() ? t("ways.swish") : null,
    bankgiro?.trim() ? t("ways.bankgiro") : null,
    bankAccount?.trim() ? t("ways.bankAccount") : null,
  ].filter((way): way is string => way !== null);

  if (ways.length === 0) {
    // Nothing to pay to is set up (Admin → Settings): say so rather than show an amount with nowhere to send it
    return (
      <Alert variant="destructive">
        <TriangleAlert />
        <AlertTitle>{t("noPayeeTitle")}</AlertTitle>
        <AlertDescription>{t("noPayee", { reference })}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start">
      {qr && (
        <figure className="flex flex-col items-center gap-2 self-center md:self-start">
          {/* eslint-disable-next-line @next/next/no-img-element -- a data: URI from the API */}
          <img
            className="size-56 rounded-md border bg-white p-2"
            src={qr}
            alt={t("qrAlt", { amount: formatAmount(amount) ?? "" })}
            width={224}
            height={224}
          />
          <figcaption className="text-muted-foreground max-w-56 text-center text-xs">{t("qrHint")}</figcaption>
        </figure>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <p>
          {t("howToPay", {
            amount: formatAmount(amount) ?? String(amount),
            ways: new Intl.ListFormat(locale, { type: "disjunction" }).format(ways),
          })}
        </p>
        {swishLink && (
          <Button
            className="md:hidden"
            nativeButton={false}
            render={<a href={swishLink} />}
          >
            <Smartphone />
            {t("openSwish")}
          </Button>
        )}
        <dl className="flex flex-col divide-y">
          {swishNumber && (
            <CopyRow
              label="Swish"
              value={swishNumber.replace(/\s/g, "")}
              shown={swishNumber}
            />
          )}
          <CopyRow
            label={t("amount")}
            value={String(amount)}
            shown={formatAmount(amount) ?? String(amount)}
          />
          <CopyRow
            label={t("reference")}
            value={reference}
            mono
          />
          {bankgiro && (
            <CopyRow
              label={t("bankgiro")}
              value={bankgiro}
            />
          )}
          {bankAccount && (
            <CopyRow
              label={t("bankAccount")}
              value={bankAccount}
            />
          )}
        </dl>
        <p className="text-muted-foreground text-sm">{t("keepReference")}</p>
      </div>
    </div>
  );
}
