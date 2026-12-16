import { count, desc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { auditLog } from "@/db/schema";
import type { SessionUser } from "@/lib/session-token";

/** Anything that can run inside or outside a transaction. */
type Executor = Pick<Db, "insert" | "select">;

export async function writeAudit(
  db: Executor,
  entry: {
    actor: SessionUser;
    action: string;
    targetType: string;
    targetId: string;
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
  },
) {
  await db.insert(auditLog).values({
    actorEmail: entry.actor.email,
    actorRole: entry.actor.role,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    before: entry.before ?? null,
    after: entry.after ?? null,
  });
}

export async function listAudit(db: Db, opts: { page: number; pageSize: number; targetId?: string }) {
  const where = opts.targetId ? eq(auditLog.targetId, opts.targetId) : undefined;
  const [rows, [{ total } = { total: 0 }]] = await Promise.all([
    db
      .select()
      .from(auditLog)
      .where(where)
      .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
      .limit(opts.pageSize)
      .offset(opts.page * opts.pageSize),
    db.select({ total: count() }).from(auditLog).where(where),
  ]);
  return { rows, total };
}
