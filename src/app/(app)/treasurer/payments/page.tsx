import { getTranslations } from "next-intl/server";
import { Download } from "lucide-react";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { RecordedTable, WaitingTable } from "@/components/treasurer/payments-tables.client";
import { getPaymentsThisYear, getWaitingRequests } from "@/lib/payments/payments.server";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/** Requests that wait for money, and the payments recorded this year, which can be undone until the year ends. */
export default async function PaymentsPage() {
  return withPolicyPage(Policies.treasurer.requireTreasurer, async () => {
    const t = await getTranslations("Treasurer");
    const [requests, done] = await Promise.all([getWaitingRequests(), getPaymentsThisYear()]);
    const today = new Date().toISOString().slice(0, 10);
    const thisYear = new Date().getFullYear();

    return (
      <Page>
        <PageHeader
          title={t("title")}
          description={t("intro")}
          actions={
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`/board/export/payments?year=${thisYear}`} />}
            >
              <Download />
              {t("exportPayments")}
            </Button>
          }
        />
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">{t("waitingTitle")}</h2>
            {requests.length > 0 && <Badge>{requests.length}</Badge>}
          </div>
          <WaitingTable
            today={today}
            rows={requests.map((request) => ({
              id: request.id,
              reference: request.reference,
              name: request.spexareName ?? "?",
              forWhat: request.memberships
                .map((item) => (item.lifetime ? t("lifeFrom", { year: item.year }) : String(item.year)))
                .filter((value, index, all) => all.indexOf(value) === index)
                .join(", "),
              amount: request.amount,
              paid: request.paid,
              status: request.status === "REPORTED" ? "REPORTED" : "OPEN",
              paidBy: request.paidBy ?? null,
              createdAt: request.createdAt,
              family: request.family,
              familyNote: request.familyNote ?? null,
              familyIncomplete: request.familyIncomplete,
            }))}
          />
        </section>
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">{t("recorded")}</h2>
            <p className="text-muted-foreground text-sm">{t("undoIntro")}</p>
          </div>
          <RecordedTable
            rows={done.map((payment) => ({
              id: payment.id,
              paidOn: payment.paidOn,
              reference: payment.reference,
              name: payment.spexareName ?? "?",
              amount: payment.amount,
              how: payment.how,
              fromBank: !!payment.transaction,
            }))}
          />
        </section>
      </Page>
    );
  });
}
