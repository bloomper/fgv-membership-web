"use client";

import { useTranslations } from "next-intl";
import { ConfirmButton } from "@bloomper/fgv-web-ui/shell/confirm-button";
import { undoPaymentAction, undoRefundAction } from "@/app/(app)/treasurer/actions.server";
import { useActionFeedback } from "@/hooks/use-action-feedback";

/** Takes back a payment, or a refund, that was recorded by mistake. */
export function UndoButton({
  id,
  refund = false,
  fromBank = false,
}: {
  id: string;
  refund?: boolean;
  /** The payment came from a bank transaction, which can then be matched again */
  fromBank?: boolean;
}) {
  const t = useTranslations("Treasurer");
  const feedback = useActionFeedback();

  return (
    <ConfirmButton
      label={t("undo")}
      title={refund ? t("confirmUndoRefund") : fromBank ? t("confirmUndoBank") : t("confirmUndo")}
      variant="ghost"
      size="sm"
      onConfirm={async () => {
        if (refund) {
          feedback(await undoRefundAction(id), t("refundUndone"));
        } else {
          feedback(await undoPaymentAction(id), t("undone"));
        }
      }}
    />
  );
}
