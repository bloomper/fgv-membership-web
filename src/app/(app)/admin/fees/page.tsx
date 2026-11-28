import { getTranslations } from "next-intl/server";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { FeesOverview } from "@/components/admin/fees-overview.client";
import { getAllFeeLevels } from "@/lib/fees/fees.server";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/** What a membership costs for a year, and the one-time fee for a life membership. */
export default async function FeesPage() {
  return withPolicyPage(Policies.admin.requireAdmin, async () => {
    const t = await getTranslations("Fees");
    const fees = await getAllFeeLevels();

    return (
      <Page>
        <PageHeader
          title={t("title")}
          description={t("intro")}
        />
        <FeesOverview
          thisYear={new Date().getFullYear()}
          fees={fees.map((fee) => ({
            id: fee.id,
            year: fee.year ?? null,
            kind: fee.kind,
            nameSv: fee.nameSv,
            nameEn: fee.nameEn,
            amount: fee.amount,
            retired: fee.retired,
          }))}
        />
      </Page>
    );
  });
}
