import { getTranslations } from "next-intl/server";
import { Download } from "lucide-react";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { RecordedTable, RefundsTable, WaitingTable } from "@/components/treasurer/payments-tables.client";
import { PaymentsYearSelect } from "@/components/treasurer/payments-year-select.client";
import { getRecordedPayments, getRefunds, getWaitingRequests } from "@/lib/payments/payments.server";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/**
 * Requests that wait for money, and the payments and refunds recorded in a year, which can be undone until it ends. This
 * year is shown unless another is picked.
 */
export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  return withPolicyPage(Policies.treasurer.requireTreasurer, async () => {
    const t = await getTranslations("Treasurer");
    const today = new Date().toISOString().slice(0, 10);
    const thisYear = new Date().getFullYear();
    const picked = Number((await searchParams).year);
    const year = Number.isInteger(picked) && picked >= 2000 && picked <= thisYear ? picked : thisYear;
    const [requests, done, refunds] = await Promise.all([
      getWaitingRequests(),
      getRecordedPayments(year),
      getRefunds(year),
    ]);
    const forWhat = (item: { year: number; lifetime: boolean }) =>
      item.lifetime ? t("lifeFrom", { year: item.year }) : String(item.year);

    return (
      <Page>
        <PageHeader
          title={t("title")}
          description={t("intro")}
          actions={
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`/board/export/payments?year=${year}`} />}
            >
              <Download />
              {t("exportPayments", { year })}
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
                .map(forWhat)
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
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{year === thisYear ? t("recorded") : t("recordedYear", { year })}</h2>
              <p className="text-muted-foreground text-sm">{t("undoIntro")}</p>
            </div>
            <PaymentsYearSelect
              year={year}
              thisYear={thisYear}
            />
          </div>
          <RecordedTable
            today={today}
            undoable={year === thisYear}
            rows={done.map((payment) => ({
              id: payment.id,
              paidOn: payment.paidOn,
              reference: payment.reference,
              name: payment.spexareName ?? "?",
              amount: payment.amount,
              how: payment.how,
              fromBank: !!payment.transaction,
              requestId: payment.requestId,
              refundable: payment.refundable,
              // A family's membership is one choice: the API ends it for everyone in the family
              memberships: payment.memberships
                .filter((item) => item.status === "PAID")
                .filter((item, index, all) => all.findIndex((other) => other.year === item.year) === index)
                .map((item) => ({ id: item.id, label: forWhat(item) })),
            }))}
          />
        </section>
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">{t("refunds")}</h2>
            <p className="text-muted-foreground text-sm">{t("refundsIntro")}</p>
          </div>
          <RefundsTable
            undoable={year === thisYear}
            rows={refunds.map((refund) => ({
              id: refund.id,
              refundedOn: refund.refundedOn,
              reference: refund.reference,
              name: refund.spexareName ?? "?",
              amount: refund.amount,
              ended: refund.ended
                .map(forWhat)
                .filter((value, index, all) => all.indexOf(value) === index)
                .join(", "),
              note: refund.note,
            }))}
          />
        </section>
      </Page>
    );
  });
}
