import { getTranslations } from "next-intl/server";
import { VerifyForm } from "@/components/register/verify-form.client";

/** The link in the verification email, and in the one to an account that got a new address (`change`). */
export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; change?: string }>;
}) {
  const t = await getTranslations("Verify");
  const { token, change } = await searchParams;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
      {token ? (
        <VerifyForm
          token={token}
          newAddress={change === "true"}
        />
      ) : <p role="alert">{t("invalid")}</p>}
    </div>
  );
}
