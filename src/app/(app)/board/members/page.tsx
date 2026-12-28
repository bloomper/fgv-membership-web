import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BellRing, Download } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Card, CardContent } from "@bloomper/fgv-web-ui/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@bloomper/fgv-web-ui/ui/table";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { FindSpexareDialog } from "@/components/members/find-spexare-dialog.client";
import { MembersTable } from "@/components/members/members-table.client";
import { MembersYearSelect } from "@/components/members/members-year-select.client";
import { getMemberTrend, listMembers } from "@/lib/members/members.server";
import { Policies } from "@/utils/policy.server";
import { withPolicyPage } from "@/utils/route.server";
import { cn } from "@bloomper/fgv-web-ui/utils";

/** Statuses that do not count, fetched besides the members so that the list can be filtered on them. */
const OTHER_STATUSES = ["PENDING", "REPORTED", "CANCELLED"];

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <Card className="gap-1 py-4">
      <CardContent className="px-4">
        <p className="text-muted-foreground text-sm">{label}</p>
        <p className="text-2xl font-bold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}

/** The members of a year, filtered on the page, how many there have been, and a way to find a person. */
export default async function MembersPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  return withPolicyPage(Policies.board.requireBoard, async () => {
    const t = await getTranslations("Members");
    const thisYear = new Date().getFullYear();
    const year = Number((await searchParams).year) || thisYear;
    const [trend, ...lists] = await Promise.all([
      getMemberTrend(),
      listMembers(year, null, null, null),
      ...OTHER_STATUSES.map((status) => listMembers(year, status, null, null)),
    ]);
    const members = lists.flat();
    const current = trend.find((count) => count.year === year);
    const years = [...new Set([...trend.map((count) => count.year), thisYear, thisYear + 1])].sort((a, b) => b - a);

    return (
      <Page>
        <PageHeader
          title={t("title")}
          actions={
            <>
              <FindSpexareDialog />
              <Button
                variant="outline"
                nativeButton={false}
                render={<a href={`/board/export/members?year=${year}`} />}
              >
                <Download />
                {t("exportMembers")}
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/board/renewals" />}
              >
                <BellRing />
                {t("renewals")}
              </Button>
            </>
          }
        />
        <div className="grid grid-cols-3 gap-3 sm:max-w-xl">
          <Stat
            label={t("membersIn", { year })}
            value={current?.members ?? 0}
          />
          <Stat
            label={t("lifetimeHeader")}
            value={current?.lifetime ?? 0}
          />
          <Stat
            label={t("joinedHeader")}
            value={current?.joined ?? 0}
          />
        </div>
        <MembersTable
          toolbarStart={
            <MembersYearSelect
              year={year}
              years={years}
            />
          }
          rows={members.map((member) => ({
            id: member.membershipId,
            spexareId: member.spexareId ?? null,
            name: member.name ?? member.spexareId ?? member.accountId ?? "",
            year: member.year,
            lifetime: member.lifetime,
            status: member.status,
            how: member.how ?? null,
            note: member.note ?? null,
            optedOut: member.optedOut,
            family: member.family,
            support: member.support,
            wasMemberLastYear: member.wasMemberLastYear,
          }))}
        />
        {trend.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("counts")}</h2>
            <div className="rounded-md border sm:max-w-xl">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("year")}</TableHead>
                    <TableHead className="text-right">{t("membersHeader")}</TableHead>
                    <TableHead className="text-right">{t("lifetimeHeader")}</TableHead>
                    <TableHead className="text-right">{t("joinedHeader")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...trend].reverse().map((count) => (
                    <TableRow
                      key={count.year}
                      className={cn(count.year === year && "bg-muted/50")}
                    >
                      <TableCell>
                        <Link
                          className="text-link hover:text-link/80 font-medium tabular-nums"
                          href={`/board/members?year=${count.year}`}
                        >
                          {count.year}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{count.members}</TableCell>
                      <TableCell className="text-right tabular-nums">{count.lifetime}</TableCell>
                      <TableCell className="text-right tabular-nums">{count.joined}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        )}
      </Page>
    );
  });
}
