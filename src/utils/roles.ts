/**
 * The roles of the FGV applications by readable name. A role that has no name here (a new one in another application)
 * is shown as it is.
 */
export const KNOWN_ROLES = [
  "USER",
  "AUTHOR",
  "EDITOR",
  "OBSERVER",
  "BOARD",
  "TREASURER",
  "ADMIN",
  "SUPER_ADMIN",
] as const;

type RoleTranslator = {
  (key: (typeof KNOWN_ROLES)[number]): string;
};

export function roleLabel(t: RoleTranslator, role: string): string {
  return (KNOWN_ROLES as readonly string[]).includes(role) ? t(role as (typeof KNOWN_ROLES)[number]) : role;
}
