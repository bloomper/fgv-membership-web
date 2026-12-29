import { getTranslations } from "next-intl/server";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { RunJobButton } from "@/components/admin/run-job-button.client";
import { getMaintenanceJobs } from "@/lib/maintenance/maintenance.server";
import { formatInstant } from "@/utils/format";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

const JOBS = [
  "PAYMENT_REMINDERS",
  "BANK_CLEANUP",
  "UNVERIFIED_REGISTRATIONS",
  "APPLICATION_CLEANUP",
  "ACCOUNTS_FOLLOW_PAYMENT",
  "EXPIRED_PERSONAL_LINKS",
  "OLD_RECORDS",
] as const;

type KnownJob = (typeof JOBS)[number];

const known = (name: string): name is KnownJob => (JOBS as readonly string[]).includes(name);

/** The jobs that run by themselves on a schedule, with their latest runs, and a button to run each now. */
export default async function MaintenancePage() {
  return withPolicyPage(Policies.admin.requireAdmin, async () => {
    const t = await getTranslations("Maintenance");
    const jobs = await getMaintenanceJobs();

    return (
      <Page variant="content">
        <PageHeader
          title={t("title")}
          description={t("intro")}
        />
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {jobs.map((job) => {
            const title = known(job.name) ? t(`jobs.${job.name}.title`) : job.name;
            const at = job.lastRun ? (formatInstant(job.lastRun) ?? job.lastRun) : "";

            return (
              <li
                key={job.name}
                className="flex flex-col gap-3 rounded-lg border p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium">{title}</h3>
                  {job.lastSucceeded === false && <Badge variant="destructive">{t("failedBadge")}</Badge>}
                </div>
                {known(job.name) && (
                  <p className="text-muted-foreground text-sm">{t(`jobs.${job.name}.description`)}</p>
                )}
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">{t("schedule")}</dt>
                  <dd>
                    <code className="text-xs">{job.schedule}</code>
                  </dd>
                  <dt className="text-muted-foreground">{t("lastRun")}</dt>
                  <dd className={job.lastSucceeded === false ? "text-destructive" : undefined}>
                    {!job.lastRun
                      ? t("neverRun")
                      : job.lastSucceeded === false
                        ? t("failed", { at })
                        : t("succeeded", { at })}
                  </dd>
                  {job.lastRun && (
                    <>
                      <dt className="text-muted-foreground">{t("result")}</dt>
                      <dd className="wrap-anywhere">
                        {typeof job.handled === "number" ? t("handled", { count: job.handled }) : job.lastResult}
                      </dd>
                    </>
                  )}
                </dl>
                <div className="mt-auto">
                  <RunJobButton
                    name={job.name}
                    title={title}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </Page>
    );
  });
}
