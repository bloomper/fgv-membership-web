import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Upload } from "lucide-react";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { ReportedTable, TransactionsTable } from "@/components/treasurer/transactions-tables.client";
import { getTransactionSuggestions, getUnmatchedTransactions } from "@/lib/bank/bank.server";
import { getWaitingRequests } from "@/lib/payments/payments.server";
import { formatAmount } from "@/utils/format";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/** Incoming bank transactions that nothing has been matched to, and reported payments that wait to be found. */
export default async function TransactionsPage() {
  return withPolicyPage(Policies.treasurer.requireTreasurer, async () => {
    const t = await getTranslations("Bank");
    const [transactions, waiting] = await Promise.all([getUnmatchedTransactions(), getWaitingRequests()]);
    const suggestions = await Promise.all(transactions.map((transaction) => getTransactionSuggestions(transaction.id)));
    const options = waiting.map((request) => ({
      id: request.id,
      label: `${request.reference} – ${request.spexareName ?? "?"} – ${formatAmount(request.amount - request.paid)}${request.status === "REPORTED" ? ` (${t("reported")})` : ""}`,
    }));
    const reported = waiting.filter((request) => request.status === "REPORTED");

    return (
      <Page>
        <PageHeader
          title={t("transactionsTitle")}
          description={t("transactionsIntro")}
          actions={
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/treasurer/import" />}
            >
              <Upload />
              {t("importTitle")}
            </Button>
          }
        />
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">{t("transactionsHeading")}</h2>
            {transactions.length > 0 && <Badge>{transactions.length}</Badge>}
          </div>
          <TransactionsTable
            options={options}
            rows={transactions.map((transaction, index) => ({
              id: transaction.id,
              bookedOn: transaction.bookedOn,
              amount: transaction.amount,
              payer: transaction.payer ?? null,
              text: transaction.text ?? null,
              releasedAt: transaction.releasedAt ?? null,
              suggested: suggestions[index].map((suggestion) => ({ id: suggestion.requestId, why: suggestion.why })),
            }))}
          />
        </section>
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">{t("reportedWithoutMatch")}</h2>
            {reported.length > 0 && <Badge variant="secondary">{reported.length}</Badge>}
          </div>
          <ReportedTable
            rows={reported.map((request) => ({
              id: request.id,
              reference: request.reference,
              name: request.spexareName ?? "?",
              amount: request.amount - request.paid,
              paidBy: request.paidBy ?? null,
              reportedAt: request.reportedAt ?? null,
            }))}
          />
        </section>
      </Page>
    );
  });
}
