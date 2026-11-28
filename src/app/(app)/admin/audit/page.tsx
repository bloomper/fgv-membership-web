import { getTranslations } from "next-intl/server";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@bloomper/fgv-web-ui/ui/table";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { ServerPagination } from "@/components/server-pagination.client";
import { pageSizeOf } from "@/utils/pagination";
import { AUDIT_PAGE_SIZE, getAuditLog } from "@/lib/audit/audit.server";
import { formatInstant } from "@/utils/format";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/** Who changed what, newest first, including changes to users' access. */
export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string; size?: string }> }) {
  return withPolicyPage(Policies.admin.requireAdmin, async () => {
    const t = await getTranslations("Audit");
    const { page: pageParam, size } = await searchParams;
    const page = Math.max(1, Number(pageParam) || 1);
    const pageSize = pageSizeOf(size, AUDIT_PAGE_SIZE);
    // One more than shown says whether there is a next page, since the log does not say how long it is
    const fetched = await getAuditLog((page - 1) * pageSize, pageSize + 1);
    const lines = fetched.slice(0, pageSize);

    return (
      <Page>
        <PageHeader
          title={t("title")}
          description={t("intro")}
        />
        <div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("when")}</TableHead>
                  <TableHead>{t("who")}</TableHead>
                  <TableHead>{t("what")}</TableHead>
                  <TableHead>{t("subject")}</TableHead>
                  <TableHead>{t("detail")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line, index) => (
                  <TableRow
                    key={`${line.at}-${index}`}
                    className="align-top"
                  >
                    <TableCell className="h-12 whitespace-nowrap">{formatInstant(line.at)}</TableCell>
                    <TableCell>{line.actorName || line.actor}</TableCell>
                    <TableCell className="font-mono text-xs">{line.action}</TableCell>
                    <TableCell className="min-w-32 break-all whitespace-normal">{line.subject ?? ""}</TableCell>
                    <TableCell className="min-w-48 whitespace-normal">{line.detail ?? ""}</TableCell>
                  </TableRow>
                ))}
                {lines.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-24 text-center whitespace-normal"
                    >
                      <DataEmpty description={null} />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <ServerPagination
            page={page}
            pageSize={pageSize}
            hasNext={fetched.length > pageSize}
          />
        </div>
      </Page>
    );
  });
}
