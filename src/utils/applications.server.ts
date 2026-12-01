import "server-only";

import { jwtDecode } from "jwt-decode";
import { getSessionContext } from "@/utils/auth.server";
import { APPLICATIONS, type Application, resolveApplications } from "@bloomper/fgv-web-ui/shell/applications";
import type { AccessTokenClaims } from "@/types/auth";

/**
 * The applications the signed-in user can switch to from Medlemskap. The addresses are read from the environment
 * at request time, so one image serves every environment; without a session only Medlemskap itself is listed.
 */
export async function getApplications(): Promise<Application[]> {
  const { accessToken } = await getSessionContext();
  const claims = accessToken ? jwtDecode<AccessTokenClaims>(accessToken) : {};

  return resolveApplications("membership", claims, process.env);
}

export type ApplicationAccess = Application & { roles: string[] };

/**
 * The applications the signed-in user can open, as {@link getApplications}, each with the user's roles on it from the
 * access token.
 */
export async function getMyApplicationAccess(): Promise<ApplicationAccess[]> {
  const { accessToken } = await getSessionContext();
  const claims = accessToken ? jwtDecode<AccessTokenClaims>(accessToken) : {};

  return resolveApplications("membership", claims, process.env).map((application) => {
    const clientId = APPLICATIONS.find((candidate) => candidate.id === application.id)?.clientId ?? "";

    return { ...application, roles: claims.resource_access?.[clientId]?.roles ?? [] };
  });
}
