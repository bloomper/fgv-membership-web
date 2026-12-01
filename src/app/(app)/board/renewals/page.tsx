import { getLocale, getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@bloomper/fgv-web-ui/ui/card";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { RecipientsTable, RenewalChoice, RenewalForm } from "@/components/members/renewal-form.client";
import { getFeeLevels } from "@/lib/membership/membership.server";
import { getRenewalPreview } from "@/lib/members/members.server";
import { formatAmount } from "@/utils/format";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/** Who a renewal reminder for the year would go to, what it says, and a way to send it. */
export default async function RenewalsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; fee?: string }>;
}) {
  return withPolicyPage(Policies.board.requireBoard, async () => {
    const t = await getTranslations("Renewals");
    const locale = await getLocale();
    const { year: yearParam, fee: feeParam } = await searchParams;
    const thisYear = new Date().getFullYear();
    // Renewal reminders are only for standard yearly fees (see RenewalService.fee on the server).
    const standard = (await getFeeLevels()).filter((fee) => fee.kind === "STANDARD" && !fee.retired && fee.year);
    const year = Number(yearParam) || thisYear + 1;
    const years = [...new Set([...standard.map((fee) => fee.year as number), thisYear, thisYear + 1, year])].sort(
      (a, b) => b - a
    );
    const fees = standard.filter((fee) => fee.year === year);
    const fee = fees.find((candidate) => candidate.id === feeParam) ?? fees[0];
    const preview = fee ? await getRenewalPreview(year, fee.id) : null;

    return (
      <Page>
        <PageHeader
          title={t("title")}
          description={t("intro")}
        />
        <RenewalChoice
          year={year}
          years={years}
          feeId={fee?.id ?? null}
          fees={fees.map((candidate) => ({
            id: candidate.id,
            label: `${locale === "sv" ? candidate.nameSv : candidate.nameEn}: ${formatAmount(candidate.amount)}`,
          }))}
        />
        {!fee ? (
          <DataEmpty
            title={t("noFeeTitle")}
            description={t("noFee", { year })}
          />
        ) : (
          preview && (
            <div className="grid items-start gap-6 xl:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>{t("emailTitle")}</CardTitle>
                  <CardDescription>{t("emailHint")}</CardDescription>
                </CardHeader>
                <CardContent>
                  {preview.count > 0 ? (
                    <RenewalForm
                      key={`${year}-${fee.id}`}
                      year={year}
                      feeLevelId={fee.id}
                      count={preview.count}
                      subject={preview.subject}
                      message={preview.message}
                      details={preview.details}
                    />
                  ) : (
                    <p className="text-muted-foreground text-sm">{t("nobodyToRemind")}</p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>{t("recipients", { count: preview.count })}</CardTitle>
                  <CardDescription>
                    {t("withoutEmail", {
                      count: preview.recipients.filter((recipient) => !recipient.hasEmail).length,
                    })}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <RecipientsTable
                    recipients={preview.recipients.map((recipient) => ({
                      id: recipient.spexareId,
                      name: recipient.name ?? recipient.spexareId,
                      hasEmail: recipient.hasEmail,
                    }))}
                  />
                </CardContent>
              </Card>
            </div>
          )
        )}
      </Page>
    );
  });
}
