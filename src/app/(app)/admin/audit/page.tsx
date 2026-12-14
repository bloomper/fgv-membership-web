import { getTranslations } from "next-intl/server";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@bloomper/fgv-web-ui/ui/table";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { ActionBadge } from "@/components/audit/action-badge.client";
import { ChangeLogFilters } from "@/components/audit/change-log-filters.client";
import { ServerPagination } from "@bloomper/fgv-web-ui/shell/server-pagination";
import { AUDIT_PAGE_SIZE, type AuditSearch, getAuditChoices, getAuditLog } from "@/lib/audit/audit.server";
import { formatInstant } from "@/utils/format";
import { pageOf, pageSizeOf } from "@bloomper/fgv-web-ui/shell/pagination";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Who changed what, newest first, including changes to users' access; filtered as in the other applications. */
export default async function ChangeLogPage({
  searchParams,
}: {
  searchParams: Promise<AuditSearch & { page?: string; size?: string }>;
}) {
  return withPolicyPage(Policies.admin.requireAdmin, async () => {
    const t = await getTranslations("Audit");
    const { page: pageParam, size, q, action, actor, from, to } = await searchParams;
    const page = pageOf(pageParam);
    const pageSize = pageSizeOf(size, AUDIT_PAGE_SIZE);
    const search: AuditSearch = {
      q: q?.trim() || undefined,
      action: action || undefined,
      actor: actor || undefined,
      // A day that is not yyyy-mm-dd is left out rather than refused
      from: from && ISO_DATE.test(from) ? from : undefined,
      to: to && ISO_DATE.test(to) ? to : undefined,
    };
    // One more than shown says whether there is a next page, since the log does not say how long it is
    const [fetched, choices] = await Promise.all([
      getAuditLog((page - 1) * pageSize, pageSize + 1, search),
      getAuditChoices(),
    ]);
    const lines = fetched.slice(0, pageSize);
    const filtered = Object.values(search).some(Boolean);

    return (
      <Page>
        <PageHeader
          title={t("title")}
          description={t("intro")}
        />
        <div className="space-y-4">
          <ChangeLogFilters
            {...search}
            actions={choices.actions}
            actors={choices.actors}
          />
          <div>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("when")}</TableHead>
                    <TableHead>{t("who")}</TableHead>
                    <TableHead>{t("what")}</TableHead>
                    <TableHead className="hidden md:table-cell">{t("subject")}</TableHead>
                    <TableHead>{t("detail")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lines.map((line, index) => (
                    <TableRow
                      key={`${line.at}-${index}`}
                      className="align-top"
                    >
                      <TableCell className="h-12 whitespace-nowrap tabular-nums">{formatInstant(line.at)}</TableCell>
                      <TableCell>{line.actorName || line.actor}</TableCell>
                      <TableCell>
                        <ActionBadge action={line.action} />
                      </TableCell>
                      <TableCell className="hidden min-w-32 break-all whitespace-normal md:table-cell">
                        {line.subject ?? ""}
                      </TableCell>
                      <TableCell className="min-w-48 whitespace-normal">{line.detail ?? ""}</TableCell>
                    </TableRow>
                  ))}
                  {lines.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-24 text-center whitespace-normal"
                      >
                        <DataEmpty
                          title={filtered ? t("noMatch") : t("empty")}
                          description={null}
                        />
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
        </div>
      </Page>
    );
  });
}
