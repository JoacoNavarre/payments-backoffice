import { describe, expect, it } from "vitest";
import { can, permissionForPath } from "@/lib/rbac";
import { signSession, verifySession } from "@/lib/session-token";

describe("rbac", () => {
  it.each([
    ["viewer", "transactions:read", true],
    ["viewer", "transactions:refund", false],
    ["viewer", "flags:write", false],
    ["operator", "transactions:refund", true],
    ["operator", "flags:write", false],
    ["operator", "audit:read", false],
    ["admin", "flags:write", true],
    ["admin", "audit:read", true],
  ] as const)("%s → %s = %s", (role, permission, expected) => {
    expect(can(role, permission)).toBe(expected);
  });

  it("maps nested routes to their permission", () => {
    expect(permissionForPath("/transactions/tx_123")).toBe("transactions:read");
    expect(permissionForPath("/audit")).toBe("audit:read");
    expect(permissionForPath("/auditing")).toBeNull();
    expect(permissionForPath("/")).toBeNull();
  });
});

describe("session token", () => {
  const user = { email: "ana@backoffice.test", name: "Ana", role: "admin" } as const;

  it("round-trips a signed session", async () => {
    expect(await verifySession(await signSession(user))).toEqual(user);
  });

  it("rejects a tampered token", async () => {
    const token = await signSession(user);
    const [h, p, s] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...user, role: "admin", email: "x@y.z" })).toString("base64url");
    expect(await verifySession(`${h}.${forged}.${s}`)).toBeNull();
    expect(await verifySession(`${h}.${p}.invalid`)).toBeNull();
    expect(await verifySession(undefined)).toBeNull();
  });
});
