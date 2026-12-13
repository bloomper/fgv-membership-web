import { AccessTokenClaims, type Role, ROLES } from "@/types/auth";

export const CLIENT_ID = "fgv-membership";

/**
 * Set for a minute when the app has asked Keycloak whether the user is already logged in to another FGV application.
 */
export const SSO_CHECKED_COOKIE = "sso_checked";

/**
 * The page a request is for, which the proxy hands to the layout so that a login can come back to it.
 */
export const RETURN_TO_HEADER = "x-fgv-return-to";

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

export const appendLogoutParams = (logoutUrl: string, locale?: string, theme?: "light" | "dark" | "system"): string => {
  if (!locale && !theme) {
    return logoutUrl;
  }

  const separator = logoutUrl.includes("?") ? "&" : "?";
  const urlParams = new URLSearchParams();

  if (locale) {
    urlParams.append("ui_locales", locale);
  }
  if (theme) {
    urlParams.append("theme", theme);
  }

  return `${logoutUrl}${separator}${urlParams.toString()}`;
};

export function normalizeTheme(value?: string): "light" | "dark" | "system" | undefined {
  if (value === "light" || value === "dark" || value === "system") return value;
  return undefined;
}

/**
 * Where to come back to after logging in: a path in this application, never another site, e.g. the page another FGV
 * application links to.
 */
export function returnPath(value: string | null): string {
  // Browsers drop tabs and newlines from addresses, so "/\t/evil.example" would become "//evil.example": refuse
  // whitespace, control characters and backslashes anywhere, not only after the first slash
  if (!value || !/^\/(?!\/)/.test(value) || /[\s\\\u0000-\u001f\u007f]/.test(value)) {
    return "/";
  }
  try {
    const url = new URL(value, "http://return.invalid");

    return url.origin === "http://return.invalid" && !url.pathname.startsWith("/api/")
      ? `${url.pathname}${url.search}${url.hash}`
      : "/";
  } catch {
    return "/";
  }
}

/**
 * The login address that comes back to the path afterwards.
 */
export function loginHref(path: string | null | undefined): string {
  const back = returnPath(path ?? null);

  return back === "/" ? "/api/auth/login" : `/api/auth/login?returnTo=${encodeURIComponent(back)}`;
}

/**
 * The address that asks Keycloak, without showing it, whether the user is logged in to another FGV application, and
 * comes back to the path either way.
 */
export function silentLoginHref(path: string | null | undefined): string {
  const back = returnPath(path ?? null);

  return back === "/" ? "/api/auth/login?silent=1" : `/api/auth/login?silent=1&returnTo=${encodeURIComponent(back)}`;
}
