import "server-only";

import { headers as requestHeaders } from "next/headers";
import { getLocale } from "next-intl/server";
import { clientIp } from "@/lib/http/client-ip";
import { getAccessToken } from "@/utils/auth.server";

/**
 * The server's plain HTTP endpoints live next to GraphQL, so their base comes from
 * API_GRAPHQL_ENDPOINT and no other variable is needed.
 */
export function apiUrl(path: string): string {
  return new URL(path, process.env.API_GRAPHQL_ENDPOINT || "http://localhost").toString();
}

/**
 * Calls a plain HTTP endpoint with the user's token and language, from the server only.
 */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  headers.set("Accept-Language", await getLocale());
  return fetch(apiUrl(path), { ...init, headers, cache: "no-store" });
}

/**
 * Calls a public endpoint of the server without the user's token: registration and personal payment links. The server
 * limits these per visitor, so the visitor's address is named in X-Client-IP, which it trusts only together with the
 * secret it shares with this web (API_CLIENT_IP_SECRET). Without the secret every visitor counts as this web's own
 * address. As Spexgram does.
 */
export async function apiFetchPublic(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const secret = process.env.API_CLIENT_IP_SECRET;
  const client = secret ? await visitorAddress() : null;

  if (client && secret) {
    headers.set("X-Client-IP", client);
    headers.set("X-Client-IP-Secret", secret);
  }
  return fetch(apiUrl(path), { ...init, headers, cache: "no-store" });
}

/** The visitor's address from the headers in front of the web, or null outside a request. */
async function visitorAddress(): Promise<string | null> {
  try {
    return clientIp(await requestHeaders());
  } catch {
    return null;
  }
}
