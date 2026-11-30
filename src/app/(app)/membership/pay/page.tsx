import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { CircleCheck } from "lucide-react";
import { type FeeChoice, PayForm } from "@/components/membership/pay-form.client";
import { getFeeLevels, getMyMembership } from "@/lib/membership/membership.server";
import { payable } from "@/lib/membership/payable";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/** Pay for a membership: one kind for one year, or for life. Years the member already has are not offered. */
export default async function PayPage() {
  return withPolicyPage(Policies.app.requireAccess, async () => {
    const t = await getTranslations("Pay");
    const locale = await getLocale();
    const [fees, mine] = await Promise.all([getFeeLevels(), getMyMembership()]);
    const thisYear = new Date().getFullYear();
    // An account that is not linked to a spexare is offered support fees only (spec 4.2)
    const offer = payable(fees, mine?.memberships ?? [], thisYear, mine?.linked ?? false);
    const choice = (fee: (typeof fees)[number]): FeeChoice => ({
      id: fee.id,
      name: locale === "sv" ? fee.nameSv : fee.nameEn,
      kind: fee.kind,
      amount: fee.amount,
    });
    const nothing = offer.years.length === 0 && !offer.lifetime;

    return (
      <Page>
        <PageHeader
          title={t("title")}
          description={nothing ? undefined : t("intro")}
        />
        {nothing ? (
          <DataEmpty
            icon={CircleCheck}
            title={offer.lifetimeMember ? t("lifetimeMemberTitle") : t("nothingToPayTitle")}
            description={offer.lifetimeMember ? t("lifetimeMember") : t("nothingToPay")}
          >
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/membership" />}
            >
              {t("back")}
            </Button>
          </DataEmpty>
        ) : (
          <PayForm
            years={offer.years.map(({ year, fees: forYear }) => ({ year, fees: forYear.map(choice) }))}
            lifetime={offer.lifetime ? choice(offer.lifetime) : null}
            thisYear={thisYear}
            lifetimeStart={offer.lifetimeStart}
          />
        )}
      </Page>
    );
  });
}
