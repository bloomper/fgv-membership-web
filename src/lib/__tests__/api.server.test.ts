import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const requestHeaders = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: requestHeaders }));
vi.mock("next-intl/server", () => ({ getLocale: async () => "sv" }));
vi.mock("@/utils/auth.server", () => ({ getAccessToken: async () => null }));

const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockClear();
  requestHeaders.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const sentHeaders = () => (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;

describe("apiFetchPublic", () => {
  it("passes the visitor's address on, so that the server's limits count each visitor", async () => {
    const { apiFetchPublic } = await import("@/lib/api.server");

    requestHeaders.mockResolvedValue(new Headers({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" }));
    await apiFetchPublic("/api/personal/abc", { headers: { "Content-Type": "application/json" } });

    expect(sentHeaders().get("x-forwarded-for")).toBe("198.51.100.2");
    expect(sentHeaders().get("content-type")).toBe("application/json");
  });

  it("sends no address when there is none, or no request to read it from", async () => {
    const { apiFetchPublic } = await import("@/lib/api.server");

    requestHeaders.mockResolvedValue(new Headers());
    await apiFetchPublic("/api/registration/verify");
    expect(sentHeaders().has("x-forwarded-for")).toBe(false);

    fetchMock.mockClear();
    requestHeaders.mockRejectedValue(new Error("outside a request"));
    await apiFetchPublic("/api/registration/verify");
    expect(sentHeaders().has("x-forwarded-for")).toBe(false);
  });
});
