import { describe, expect, it } from "vitest";
import {
  extractRolesFromClaims,
  hasAccess,
  isAdmin,
  isBoard,
  isTreasurer,
  loginHref,
  returnPath,
  silentLoginHref,
} from "@/utils/auth";

describe("extractRolesFromClaims", () => {
  it("reads the fgv-membership client roles only, with the roles below the highest", () => {
    expect(
      extractRolesFromClaims({
        resource_access: {
          "fgv-membership": { roles: ["TREASURER", "SYNC"] },
          "fgv-spexregister": { roles: ["ADMIN"] },
        },
      })
    ).toEqual(["USER", "BOARD", "TREASURER"]);
    expect(extractRolesFromClaims({ resource_access: { "fgv-membership": { roles: ["ADMIN"] } } })).toEqual([
      "USER",
      "BOARD",
      "TREASURER",
      "ADMIN",
    ]);
  });

  it("ignores roles that are not people's, and gives none without the claim", () => {
    expect(extractRolesFromClaims({ resource_access: { "fgv-membership": { roles: ["SYNC", "PAYMENT"] } } })).toEqual(
      []
    );
    expect(extractRolesFromClaims({})).toEqual([]);
    expect(extractRolesFromClaims({ resource_access: { "fgv-spexregister": { roles: ["USER"] } } })).toEqual([]);
  });
});

describe("role helpers", () => {
  it("tells the roles apart", () => {
    expect(hasAccess(["USER"])).toBe(true);
    expect(hasAccess([])).toBe(false);
    expect(isBoard(["USER"])).toBe(false);
    expect(isBoard(["USER", "BOARD"])).toBe(true);
    expect(isTreasurer(["USER", "BOARD"])).toBe(false);
    expect(isTreasurer(["USER", "BOARD", "TREASURER"])).toBe(true);
    expect(isAdmin(["USER", "BOARD", "TREASURER", "ADMIN"])).toBe(true);
  });
});

describe("coming back after logging in", () => {
  it("keeps a path in this application with its query and fragment", () => {
    expect(returnPath("/pages/42?tab=2#roles")).toBe("/pages/42?tab=2#roles");
    expect(returnPath("/")).toBe("/");
  });

  it("never leads to another site or to the API", () => {
    for (const value of [
      null,
      "",
      "pages",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "/\n/evil.example",
      "https://evil.example/",
      "/api/auth/login",
    ]) {
      expect(returnPath(value)).toBe("/");
    }
  });

  it("builds the login addresses, leaving out the start page", () => {
    expect(loginHref("/pages/42?tab=2")).toBe("/api/auth/login?returnTo=%2Fpages%2F42%3Ftab%3D2");
    expect(loginHref("/")).toBe("/api/auth/login");
    expect(loginHref(null)).toBe("/api/auth/login");
    expect(silentLoginHref("/pages/42")).toBe("/api/auth/login?silent=1&returnTo=%2Fpages%2F42");
    expect(silentLoginHref("//evil.example")).toBe("/api/auth/login?silent=1");
  });
});
