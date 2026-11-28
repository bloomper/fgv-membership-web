"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";

type Variant = "default" | "secondary" | "destructive" | "outline";

type Translator = ReturnType<typeof useTranslations<"Audit">>;

/** An action by name, or its code when it has none (one added on the server since). */
export function actionLabel(t: Translator, action: string): string {
  return t.has(`actions.${action}`) ? t(`actions.${action}` as never) : action;
}

function variantOf(action: string): Variant {
  return /REJECT|DELETED|DISMISSED|UNDONE|CANCELLED|REMOVED|DEACTIVATE/.test(action)
    ? "destructive"
    : /RECORDED|MATCHED|ACCEPTED|ACTIVATE|WAIVER/.test(action)
      ? "default"
      : action.startsWith("ACCESS") || action.endsWith("SAVED") || action.endsWith("_SET")
        ? "secondary"
        : "outline";
}

/** An action in the change log, by name and coloured by what it did, as in Spexipedia. */
export function ActionBadge({ action }: { action: string }) {
  const t = useTranslations("Audit");

  return <Badge variant={variantOf(action)}>{actionLabel(t, action)}</Badge>;
}
