import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@bloomper/fgv-web-ui/ui/table";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { listUnpaidAccounts } from "@/lib/users/users.server";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/**
 * Who the payment rule would disable today (spec 5.14), so that administrators can mark exemptions and the board can
 * link members whose account is not linked to their spexare before the deadline.
 */
export default async function UnpaidAccountsPage() {
  return withPolicyPage(Policies.admin.requireAdmin, async () => {
    const t = await getTranslations("Users");
    const accounts = await listUnpaidAccounts();

    return (
      <Page>
        <PageHeader
          title={t("unpaidAccounts")}
          eyebrow={
            <Link
              className="text-link hover:text-link/80"
              href="/admin/users"
            >
              ← {t("title")}
            </Link>
          }
          badges={<Badge variant="secondary">{accounts.length}</Badge>}
          description={t("unpaidAccountsHelp")}
        />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("name")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("email")}</TableHead>
                <TableHead>{t("spexare")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((account) => (
                <TableRow key={account.user.id}>
                  <TableCell className="h-12">
                    <Link
                      className="text-link hover:text-link/80 font-medium"
                      href={`/admin/users/${account.user.id}`}
                    >
                      {account.user.displayName}
                    </Link>
                    <div className="text-muted-foreground text-xs md:hidden">{account.user.email}</div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{account.user.email}</TableCell>
                  <TableCell>
                    {account.spexareId ? (
                      <Link
                        className="text-link hover:text-link/80"
                        href={`/board/members/${account.spexareId}`}
                      >
                        {t("linked")}
                      </Link>
                    ) : (
                      <Badge variant="outline">{t("notLinked")}</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {accounts.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="h-24 text-center whitespace-normal"
                  >
                    <DataEmpty
                      title={t("noUnpaidAccounts")}
                      description={null}
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Page>
    );
  });
}
