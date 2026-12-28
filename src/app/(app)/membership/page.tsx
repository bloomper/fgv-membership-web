import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Card, CardContent } from "@bloomper/fgv-web-ui/ui/card";
import { BadgeCheck, CalendarClock, CreditCard } from "lucide-react";
import { ApplyForm } from "@/components/membership/apply-form.client";
import { MyApplications } from "@/components/membership/my-applications.client";
import { getFeeLevels, getMyApplication, getMyMembership } from "@/lib/membership/membership.server";
import { payable } from "@/lib/membership/payable";
import { getMyApplicationAccess } from "@/utils/applications.server";
import { requireUser } from "@/utils/auth.server";
import { formatAmount } from "@/utils/format";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";
import { cn } from "@bloomper/fgv-web-ui/utils";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";

/**
 * A person's own membership: what they have and what waits for payment. An account that is not linked to a spexare may
 * hold support memberships, and is offered to apply to be linked (spec 4.2, 5.6).
 */
export default async function MembershipPage() {
  return withPolicyPage(Policies.app.requireAccess, async () => {
    const t = await getTranslations("Membership");
    const { session } = await requireUser();
    const found = await getMyMembership();
    const mine = found ?? { linked: false, memberships: [], requests: [] };
    const application = mine.linked ? null : await getMyApplication();
    const applySection = !mine.linked && (
      <section className="space-y-3">
        {application?.status === "PENDING" ? (
          <p
            role="status"
            className="font-semibold"
          >
            {t("applicationPending")}
          </p>
        ) : (
          <>
            {application?.status === "REJECTED" && (
              <p role="status">
                {t("applicationRejected")}
                {application.decisionMessage ? `: ${application.decisionMessage}` : ""}
              </p>
            )}
            <h2 className="text-lg font-semibold">{t("applyTitle")}</h2>
            <p className="text-muted-foreground text-sm">{t("applyIntro")}</p>
            <ApplyForm defaultName={session?.user.name ?? ""} />
          </>
        )}
      </section>
    );

    const waiting = mine.requests.filter((request) => request.status === "OPEN" || request.status === "REPORTED");
    const [fees, applications] = await Promise.all([getFeeLevels(), getMyApplicationAccess()]);
    const thisYear = new Date().getFullYear();
    const offer = payable(fees, mine.memberships, thisYear, mine.linked);
    const canPay = offer.years.length > 0 || !!offer.lifetime;
    const counts = (status: string) => status === "PAID" || status === "WAIVED";
    const lifetime = mine.memberships.find((membership) => membership.lifetime && counts(membership.status));
    const current =
      lifetime && lifetime.year <= thisYear
        ? lifetime
        : mine.memberships.find(
            (membership) => !membership.lifetime && membership.year === thisYear && counts(membership.status)
          );
    const memberships = [...mine.memberships].sort((a, b) => b.year - a.year);
    const payButton = canPay && (
      <Button
        nativeButton={false}
        render={<Link href="/membership/pay" />}
      >
        <CreditCard />
        {mine.linked ? t("pay") : t("paySupport")}
      </Button>
    );

    return (
      <Page variant="content">
        <PageHeader
          title={t("title")}
          description={mine.linked ? undefined : t("notLinked")}
          actions={payButton}
        />

        <Card>
          <CardContent className="flex items-center gap-4">
            <span
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-full",
                current ? "bg-primary/10 text-link" : "bg-muted text-muted-foreground"
              )}
            >
              {current ? <BadgeCheck className="size-6" /> : <CalendarClock className="size-6" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold">
                {current
                  ? current.lifetime
                    ? t("statusLifetime", { year: current.year })
                    : t("statusMember", { year: thisYear })
                  : t("statusNotMember", { year: thisYear })}
              </p>
              <p className="text-muted-foreground text-sm">
                {current ? t("statusMemberHint") : canPay ? t("statusNotMemberHint") : t("statusNothingToPay")}
              </p>
            </div>
          </CardContent>
        </Card>

        {waiting.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("waiting")}</h2>
            <ul className="grid gap-3 lg:grid-cols-2">
              {waiting.map((request) => (
                <li key={request.id}>
                  <Link
                    href={`/membership/pay/${request.id}`}
                    className="hover:bg-accent/50 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border p-3 transition-colors"
                  >
                    <span className="font-mono font-semibold">{request.reference}</span>
                    <span className="tabular-nums">{formatAmount(request.amount)}</span>
                    <Badge variant={request.status === "REPORTED" ? "secondary" : "outline"}>
                      {t(`requestStatus.${request.status}`)}
                    </Badge>
                    <span className="text-link ml-auto text-sm">{t("showPayment")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("memberships")}</h2>
          {memberships.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("none")}</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {memberships.map((membership) => (
                <li
                  key={membership.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                >
                  <span className="font-medium tabular-nums">
                    {membership.lifetime ? t("lifetimeFrom", { year: membership.year }) : membership.year}
                  </span>
                  <Badge variant={counts(membership.status) ? "default" : "secondary"}>
                    {t(`status.${membership.status}`)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        {applySection}

        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">{t("applications")}</h2>
            <p className="text-muted-foreground text-sm">{t("applicationsHint")}</p>
          </div>
          <MyApplications
            applications={applications.map((application) => ({
              id: application.id,
              url: application.url,
              current: application.current,
              roles: application.roles,
            }))}
          />
        </section>
      </Page>
    );
  });
}
