import { getTranslations } from "next-intl/server";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { ApplicationsTable } from "@/components/applications/applications-table.client";
import { getPendingApplications } from "@/lib/applications/applications.server";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/** Applications for a membership: the board links each to a spexare in the register, or creates one. */
export default async function ApplicationsPage() {
  return withPolicyPage(Policies.board.requireBoard, async () => {
    const t = await getTranslations("Applications");
    const applications = await getPendingApplications();

    return (
      <Page>
        <PageHeader
          title={t("title")}
          badges={applications.length > 0 ? <Badge>{applications.length}</Badge> : undefined}
          description={t("intro")}
        />
        <ApplicationsTable
          applications={applications.map((application) => ({
            id: application.id,
            name: application.applicantName,
            email: application.applicantEmail ?? null,
            text: application.text,
            createdAt: application.createdAt,
          }))}
        />
      </Page>
    );
  });
}
