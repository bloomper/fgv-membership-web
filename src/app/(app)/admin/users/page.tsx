import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@bloomper/fgv-web-ui/ui/table";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { UsersToolbar } from "@/components/admin/users-toolbar.client";
import { ServerPagination } from "@bloomper/fgv-web-ui/shell/server-pagination";
import { pageOf, pageSizeOf } from "@bloomper/fgv-web-ui/shell/pagination";
import { listNewAccounts, listUsers, USER_STATUSES } from "@/lib/users/users.server";
import { formatDate } from "@/utils/format";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

const DEFAULT_PAGE_SIZE = 25;

/** The accounts of FGV's applications; Keycloak pages through them, so the page does too. */
export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string; size?: string }>;
}) {
  return withPolicyPage(Policies.admin.requireAdmin, async () => {
    const t = await getTranslations("Users");
    const { q = "", status, page, size } = await searchParams;
    const selected = USER_STATUSES.find((candidate) => candidate === status);
    const pageSize = pageSizeOf(size, DEFAULT_PAGE_SIZE);
    const current = pageOf(page);
    const [users, newAccounts] = await Promise.all([
      listUsers(q, selected, (current - 1) * pageSize, pageSize),
      listNewAccounts(),
    ]);
    const toApprove = newAccounts.filter((account) => !account.waiting).length;
    const pages = Math.max(1, Math.ceil((users?.total ?? 0) / pageSize));
    const filtered = !!q || !!selected;

    return (
      <Page>
        <PageHeader
          title={t("title")}
          badges={users ? <Badge variant="secondary">{users.total}</Badge> : undefined}
          actions={
            <>
              <Button
                variant={toApprove > 0 ? "default" : "outline"}
                nativeButton={false}
                render={<Link href="/admin/users/new" />}
              >
                {t("newAccounts")}
                {toApprove > 0 && <Badge variant="secondary">{toApprove}</Badge>}
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/admin/users/unpaid" />}
              >
                {t("unpaidAccounts")}
              </Button>
            </>
          }
        />
        <div className="space-y-4">
          <UsersToolbar
            q={q}
            status={selected ?? null}
            statuses={USER_STATUSES}
          />
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("name")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("email")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t("registered")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.items.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="h-12">
                      <Link
                        className="text-link hover:text-link/80 font-medium"
                        href={`/admin/users/${user.id}`}
                      >
                        {user.displayName}
                      </Link>
                      <div className="text-muted-foreground text-xs md:hidden">{user.email}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{user.email}</TableCell>
                    <TableCell>
                      <Badge variant={user.status === "ACTIVE" ? "secondary" : "outline"}>
                        {t(`statuses.${user.status}`)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{formatDate(user.createdAt)}</TableCell>
                  </TableRow>
                ))}
                {!users?.items.length && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-24 text-center whitespace-normal"
                    >
                      <DataEmpty
                        title={t("none")}
                        description={filtered ? undefined : null}
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <ServerPagination
            page={current}
            pageSize={pageSize}
            pages={pages}
          />
        </div>
      </Page>
    );
  });
}
