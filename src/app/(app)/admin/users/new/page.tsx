import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@bloomper/fgv-web-ui/ui/table";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { listNewAccounts } from "@/lib/users/users.server";
import { formatDate } from "@/utils/format";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";

/** Registrants whose address is verified and who wait for approval, oldest first (spec 5.12). */
export default async function NewAccountsPage() {
  return withPolicyPage(Policies.admin.requireAdmin, async () => {
    const t = await getTranslations("Users");
    const accounts = await listNewAccounts();

    return (
      <Page>
        <PageHeader
          title={t("newAccounts")}
          eyebrow={
            <Link
              className="text-link hover:text-link/80"
              href="/admin/users"
            >
              ← {t("title")}
            </Link>
          }
          badges={<Badge variant="secondary">{accounts.length}</Badge>}
          description={t("newAccountsHelp")}
        />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("name")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("registrationMessage")}</TableHead>
                <TableHead>{t("status")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("registered")}</TableHead>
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
                    <div className="text-muted-foreground text-xs">{account.user.email}</div>
                  </TableCell>
                  <TableCell className="hidden max-w-md truncate md:table-cell">
                    {account.user.registrationMessage ?? ""}
                  </TableCell>
                  <TableCell>
                    <Badge variant={account.waiting ? "secondary" : "outline"}>
                      {account.waiting ? t("waitingForPayment") : t("toApprove")}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{formatDate(account.user.createdAt)}</TableCell>
                </TableRow>
              ))}
              {accounts.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="h-24 text-center whitespace-normal"
                  >
                    <DataEmpty
                      title={t("noNewAccounts")}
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
