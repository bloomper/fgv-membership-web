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
  vi.unstubAllEnvs();
});

const sentHeaders = () => (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;

describe("apiFetchPublic", () => {
  it("names the visitor's address with the shared secret, so that the server's limits count each visitor", async () => {
    const { apiFetchPublic } = await import("@/lib/api.server");

    vi.stubEnv("API_CLIENT_IP_SECRET", "s3cret");
    requestHeaders.mockResolvedValue(new Headers({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" }));
    await apiFetchPublic("/api/personal/abc", { headers: { "Content-Type": "application/json" } });

    expect(sentHeaders().get("x-client-ip")).toBe("198.51.100.2");
    expect(sentHeaders().get("x-client-ip-secret")).toBe("s3cret");
    expect(sentHeaders().get("content-type")).toBe("application/json");
  });

  it("names no address without the secret, without an address or outside a request", async () => {
    const { apiFetchPublic } = await import("@/lib/api.server");

    vi.stubEnv("API_CLIENT_IP_SECRET", "");
    requestHeaders.mockResolvedValue(new Headers({ "x-forwarded-for": "198.51.100.2" }));
    await apiFetchPublic("/api/registration/verify");
    expect(sentHeaders().has("x-client-ip")).toBe(false);

    vi.stubEnv("API_CLIENT_IP_SECRET", "s3cret");
    fetchMock.mockClear();
    requestHeaders.mockResolvedValue(new Headers());
    await apiFetchPublic("/api/registration/verify");
    expect(sentHeaders().has("x-client-ip")).toBe(false);

    fetchMock.mockClear();
    requestHeaders.mockRejectedValue(new Error("outside a request"));
    await apiFetchPublic("/api/registration/verify");
    expect(sentHeaders().has("x-client-ip-secret")).toBe(false);
  });
});
