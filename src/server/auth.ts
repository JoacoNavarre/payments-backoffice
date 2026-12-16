import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { can, type Permission } from "@/lib/rbac";
import { SESSION_COOKIE, verifySession, type SessionUser } from "@/lib/session-token";

/** Data Access Layer entry point: every page and action resolves the user here. */
export async function getCurrentUser(): Promise<SessionUser> {
  const user = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) redirect("/login");
  return user;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!can(user.role, permission)) redirect("/forbidden");
  return user;
}

export class PermissionError extends Error {}

/** For Server Actions: return an error state instead of redirecting mid-form. */
export async function assertPermission(permission: Permission): Promise<SessionUser> {
  const user = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) throw new PermissionError("Your session expired. Sign in again.");
  if (!can(user.role, permission)) throw new PermissionError("You don't have permission to do this.");
  return user;
}
