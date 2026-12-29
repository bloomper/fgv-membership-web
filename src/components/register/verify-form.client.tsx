"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { verifyAction } from "@/app/(public)/register/actions.server";

/**
 * A button, not a link that acts on its own: mail scanners open links, and that must not use the token up. An account with
 * a new address has its password and its access, so the texts are others.
 */
export function VerifyForm({ token, newAddress = false }: { token: string; newAddress?: boolean }) {
  const t = useTranslations("Verify");
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "ok" | "invalid">("idle");

  if (status === "ok") {
    return <p role="status">{newAddress ? t("doneAddress") : t("done")}</p>;
  }

  return (
    <div className="space-y-4">
      {status === "invalid" && (
        <p
          role="alert"
          className="text-destructive text-sm"
        >
          {newAddress ? t("invalidAddress") : t("invalid")}
        </p>
      )}
      <p>{newAddress ? t("explainAddress") : t("explain")}</p>
      <Button
        disabled={pending}
        onClick={() => startTransition(async () => setStatus((await verifyAction(token)) ? "ok" : "invalid"))}
      >
        {t("confirm")}
      </Button>
    </div>
  );
}
