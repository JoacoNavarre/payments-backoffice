import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";
import { ROLES } from "./rbac";

/** Edge-safe and framework-free: used by proxy.ts, Server Components and tests. */
export const SESSION_COOKIE = "bo_session";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

export const SessionUser = z.object({
  email: z.email(),
  name: z.string(),
  role: z.enum(ROLES),
});
export type SessionUser = z.infer<typeof SessionUser>;

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error("AUTH_SECRET must be set in production");
  }
  return new TextEncoder().encode(value ?? "dev-only-secret-change-me-dev-only-secret");
}

export async function signSession(user: SessionUser): Promise<string> {
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const parsed = SessionUser.safeParse(payload);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
