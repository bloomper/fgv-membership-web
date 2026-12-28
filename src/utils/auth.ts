import { AccessTokenClaims, type Role, ROLES } from "@/types/auth";

// Signing in and out is the same in every application
export {
  SSO_CHECKED_COOKIE,
  RETURN_TO_HEADER,
  normalizeTheme,
  returnPath,
  loginHref,
  silentLoginHref,
} from "@bloomper/fgv-web-ui/shell/auth";

export const CLIENT_ID = "fgv-membership";

export const hasAccess = (roles: readonly Role[]) => roles.includes("USER");
export const isBoard = (roles: readonly Role[]) => roles.includes("BOARD");
export const isTreasurer = (roles: readonly Role[]) => roles.includes("TREASURER");
export const isAdmin = (roles: readonly Role[]) => roles.includes("ADMIN");

/**
 * The roles in the access token on `fgv-membership`, with the roles they include: the highest role held and every
 * one below it. Roles that are not people's, such as the service roles, are ignored.
 */
export function extractRolesFromClaims(claims: AccessTokenClaims): Role[] {
  const held = claims.resource_access?.[CLIENT_ID]?.roles ?? [];
  const top = Math.max(...ROLES.map((role, index) => (held.includes(role) ? index : -1)));

  return ROLES.slice(0, top + 1);
}
