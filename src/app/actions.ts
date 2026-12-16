"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { getDb } from "@/db/client";
import { DEMO_USERS } from "@/lib/demo-users";
import { parseMoneyToCents } from "@/lib/money";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession } from "@/lib/session-token";
import { assertPermission, PermissionError } from "@/server/auth";
import { FlagUpdate, updateFlag } from "@/server/services/flags";
import { RefundError, RefundInput, refundTransaction } from "@/server/services/transactions";

/** Only allow same-site relative paths after login (no open redirects). */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function signInAs(form: FormData) {
  const user = DEMO_USERS.find((u) => u.email === form.get("email"));
  if (!user) redirect("/login");
  const { email, name, role } = user;
  (await cookies()).set(SESSION_COOKIE, await signSession({ email, name, role }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

export type FormState =
  | { status: "idle" }
  | { status: "success"; message: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> };

export async function issueRefund(transactionId: string, _prev: FormState, form: FormData): Promise<FormState> {
  try {
    const actor = await assertPermission("transactions:refund");
    const amount = parseMoneyToCents(String(form.get("amount") ?? ""));
    if (amount === null) {
      return { status: "error", message: "Check the amount", fieldErrors: { amount: "Enter an amount like 1.500,00" } };
    }
    const parsed = RefundInput.safeParse({ transactionId, amount, reason: form.get("reason") });
    if (!parsed.success) {
      const reason = parsed.error.issues.find((i) => i.path[0] === "reason")?.message;
      return { status: "error", message: "Check the form", fieldErrors: reason ? { reason } : {} };
    }
    await refundTransaction(await getDb(), parsed.data, actor);
  } catch (err) {
    if (err instanceof PermissionError) return { status: "error", message: err.message };
    if (err instanceof RefundError) {
      return {
        status: "error",
        message: err.message,
        ...(err.code === "exceeds_refundable" || err.code === "invalid_amount"
          ? { fieldErrors: { amount: err.message } }
          : {}),
      };
    }
    throw err;
  }
  // KPIs are cached across requests: expire them so the dashboard shows the refund.
  updateTag("metrics");
  return { status: "success", message: "Refund issued" };
}

export async function saveFlag(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const actor = await assertPermission("flags:write");
    const parsed = FlagUpdate.safeParse({
      key: form.get("key"),
      enabled: form.get("enabled") === "on",
      rollout: Number(form.get("rollout")),
    });
    if (!parsed.success) return { status: "error", message: "Rollout must be between 0 and 100" };
    await updateFlag(await getDb(), parsed.data, actor);
  } catch (err) {
    if (err instanceof PermissionError) return { status: "error", message: err.message };
    throw err;
  }
  refresh();
  return { status: "success", message: "Saved" };
}
