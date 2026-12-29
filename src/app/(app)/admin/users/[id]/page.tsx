import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { ApproveForm } from "@/components/admin/approve-form.client";
import { AccessForm, ExemptForm, RejectForm, UserActionButton, UserDetailsForm } from "@/components/admin/user-controls.client";
import { getFeeLevels } from "@/lib/membership/membership.server";
import { GraphQLRequestError } from "@/lib/graphql.server";
import { getUser, listNewAccounts } from "@/lib/users/users.server";
import { formatDate } from "@/utils/format";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";

/** One account: its access to each application, and what an administrator can do with it. */
export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return withPolicyPage(Policies.admin.requireAdmin, async () => {
    const t = await getTranslations("Users");
    const user = await getUser(id).catch((error) => {
      if (error instanceof GraphQLRequestError) {
        notFound();
      }
      throw error;
    });

    if (!user) {
      notFound();
    }

    // An approved account whose new address is not confirmed yet is unverified too, but it is not up for approval
    const pending =
      user.status === "PENDING" ||
      (user.status === "UNVERIFIED" && !user.access.some((access) => access.highest));
    const approvable = user.status === "PENDING" && user.emailVerified;
    const [waiting, fees, locale] = approvable
      ? await Promise.all([
          listNewAccounts().then((accounts) => accounts.find((account) => account.user.id === user.id)?.waiting ?? false),
          getFeeLevels(),
          getLocale(),
        ])
      : [false, [], "sv"];
    const today = new Date().toISOString().slice(0, 10);

    return (
      <Page variant="content">
        <PageHeader
          title={user.displayName}
          eyebrow={
            <Link
              className="text-link hover:text-link/80"
              href="/admin/users"
            >
              ← {t("title")}
            </Link>
          }
          badges={<Badge variant="secondary">{t(`statuses.${user.status}`)}</Badge>}
          description={`${user.email}${user.createdAt ? ` · ${t("registered")} ${formatDate(user.createdAt)}` : ""}`}
        />

        {user.registrationMessage && (
          <section className="space-y-1">
            <h2 className="text-lg font-semibold">{t("registrationMessage")}</h2>
            <p className="rounded-lg border p-3 whitespace-pre-wrap">{user.registrationMessage}</p>
          </section>
        )}

        {approvable && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("approve")}</h2>
            {waiting ? (
              <p
                role="status"
                className="text-sm"
              >
                {t("approvedWaiting")}
              </p>
            ) : (
              <>
                <p className="text-muted-foreground text-sm">{t("approveHelp")}</p>
                <ApproveForm
                  userId={user.id}
                  today={today}
                  fees={fees.map((fee) => ({
                    id: fee.id,
                    name: locale === "sv" ? fee.nameSv : fee.nameEn,
                    kind: fee.kind,
                    year: fee.year ?? null,
                    lifetime: fee.lifetime,
                    amount: fee.amount,
                  }))}
                />
              </>
            )}
          </section>
        )}

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("applications")}</h2>
          <p className="text-muted-foreground text-sm">{t("applicationsHelp")}</p>
          <ul className="divide-y">
            {user.access.map((access) => (
              <li
                key={access.clientId}
                className="flex flex-wrap items-center gap-3 py-3"
              >
                <div className="min-w-48 flex-1">
                  <p className="font-medium">{access.name}</p>
                  {!access.consistent && <p className="text-sm text-amber-600">{t("inconsistent")}</p>}
                </div>
                <AccessForm
                  userId={user.id}
                  clientId={access.clientId}
                  ladder={access.ladder}
                  highest={access.highest ?? null}
                />
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("account")}</h2>
          <div className="flex flex-wrap gap-2">
            {user.enabled ? (
              <UserActionButton
                userId={user.id}
                action="deactivate"
                label={t("deactivate")}
                confirm={t("confirmDeactivate")}
              />
            ) : (
              <UserActionButton
                userId={user.id}
                action="activate"
                label={t("activate")}
              />
            )}
            {!user.emailVerified && (
              <UserActionButton
                userId={user.id}
                action="resendVerification"
                label={t("resendVerification")}
              />
            )}
            <UserActionButton
              userId={user.id}
              action="setPassword"
              label={t("sendSetPassword")}
            />
            <UserActionButton
              userId={user.id}
              action="resetPassword"
              label={t("sendPasswordReset")}
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("details")}</h2>
          <UserDetailsForm
            userId={user.id}
            details={{
              firstName: user.firstName ?? "",
              lastName: user.lastName ?? "",
              email: user.email ?? "",
              locale: user.locale?.startsWith("en") ? "en" : "sv",
            }}
          />
        </section>

        {!pending && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("payment")}</h2>
            <p className="text-muted-foreground text-sm">
              {user.status === "UNPAID" ? t("unpaidHelp") : t("paymentHelp")}
            </p>
            <ExemptForm
              userId={user.id}
              exempt={user.exempt}
              until={user.exemptUntil ?? null}
              note={user.exemptNote ?? null}
            />
          </section>
        )}

        {pending && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("reject")}</h2>
            <RejectForm userId={user.id} />
          </section>
        )}
      </Page>
    );
  });
}
