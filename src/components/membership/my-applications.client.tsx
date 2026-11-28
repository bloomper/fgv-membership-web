"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { APPLICATION_ICONS } from "@bloomper/fgv-web-ui/shell/app-switcher";
import type { ApplicationId } from "@bloomper/fgv-web-ui/shell/applications";
import { KNOWN_ROLES, roleLabel } from "@/utils/roles";

/** The highest role the user has on an application, by the order of the roles across the applications. */
function highestRole(roles: string[]): string | null {
  const known = roles.filter((role) => (KNOWN_ROLES as readonly string[]).includes(role));

  return known.sort((a, b) => KNOWN_ROLES.indexOf(b as never) - KNOWN_ROLES.indexOf(a as never))[0] ?? null;
}

/** The FGV applications the user can open, each with their role on it, as tiles that open the application. */
export function MyApplications({
  applications,
}: {
  applications: { id: ApplicationId; url: string; current: boolean; roles: string[] }[];
}) {
  const t = useTranslations("FgvUi");
  const tr = useTranslations("Roles");

  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {applications.map((application) => {
        const Icon = APPLICATION_ICONS[application.id];
        const role = highestRole(application.roles);
        const name = t(`applications.${application.id}`);

        return (
          <li key={application.id}>
            <a
              href={application.url}
              className="hover:bg-accent/50 focus-visible:ring-ring/50 group flex h-full items-center gap-3 rounded-lg border p-3 transition-colors outline-none focus-visible:ring-[3px]"
            >
              <span className="bg-primary text-primary-foreground flex size-10 shrink-0 items-center justify-center rounded-md">
                <Icon className="size-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{name}</span>
                {role && <span className="text-muted-foreground truncate text-sm">{roleLabel(tr, role)}</span>}
              </span>
              {!application.current && (
                <ArrowUpRight className="text-muted-foreground group-hover:text-foreground size-4 shrink-0" />
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
