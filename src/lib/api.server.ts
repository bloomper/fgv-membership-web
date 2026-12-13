import "server-only";

import { headers as requestHeaders } from "next/headers";
import { getLocale } from "next-intl/server";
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
 * The visitor's address, as the reverse proxy in front of the web passed it on (the first X-Forwarded-For entry), or null
 * outside a request.
 */
export async function visitorAddress(): Promise<string | null> {
  try {
    return (await requestHeaders()).get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  } catch {
    return null;
  }
}

/**
 * Calls a public endpoint of the server without the user's token: registration and personal payment links. The
 * visitor's address is passed on, because the server limits these per address; without it every visitor would count
 * against this web's own address and share one limit.
 */
export async function apiFetchPublic(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const address = await visitorAddress();

  if (address) {
    headers.set("X-Forwarded-For", address);
  }
  return fetch(apiUrl(path), { ...init, headers, cache: "no-store" });
}
