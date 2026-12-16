import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { merchants, PAYMENT_METHODS, refunds, transactions, TX_STATUSES } from "@/db/schema";
import type { SessionUser } from "@/lib/session-token";
import { writeAudit } from "./audit";

export const PAGE_SIZES = [10, 25, 50] as const;

/** URL search params → validated query. Bad values fall back to defaults instead of erroring. */
export const TransactionQuery = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(TX_STATUSES).optional().catch(undefined),
  method: z.enum(PAYMENT_METHODS).optional().catch(undefined),
  sort: z.enum(["createdAt", "amount"]).catch("createdAt"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.coerce.number().int().min(0).max(10_000).catch(0),
  pageSize: z.coerce
    .number()
    .refine((n) => (PAGE_SIZES as readonly number[]).includes(n))
    .catch(25),
});
export type TransactionQuery = z.infer<typeof TransactionQuery>;

export function parseTransactionQuery(params: Record<string, string | string[] | undefined>) {
  const flat = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  return TransactionQuery.parse(flat);
}

export async function listTransactions(db: Db, query: TransactionQuery) {
  const filters: SQL[] = [];
  if (query.status) filters.push(eq(transactions.status, query.status));
  if (query.method) filters.push(eq(transactions.method, query.method));
  if (query.q) {
    // Escape LIKE wildcards typed by the user.
    const term = `%${query.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    filters.push(
      or(
        ilike(transactions.id, term),
        ilike(transactions.customerEmail, term),
        ilike(merchants.name, term),
      )!,
    );
  }
  const where = filters.length ? and(...filters) : undefined;
  const sortCol = query.sort === "amount" ? transactions.amount : transactions.createdAt;
  const order = query.dir === "asc" ? asc(sortCol) : desc(sortCol);

  const [rows, [{ total } = { total: 0 }]] = await Promise.all([
    db
      .select({
        id: transactions.id,
        createdAt: transactions.createdAt,
        merchant: merchants.name,
        customerEmail: transactions.customerEmail,
        method: transactions.method,
        status: transactions.status,
        amount: transactions.amount,
        refundedAmount: transactions.refundedAmount,
        currency: transactions.currency,
      })
      .from(transactions)
      .innerJoin(merchants, eq(merchants.id, transactions.merchantId))
      .where(where)
      .orderBy(order, desc(transactions.id))
      .limit(query.pageSize)
      .offset(query.page * query.pageSize),
    db
      .select({ total: count() })
      .from(transactions)
      .innerJoin(merchants, eq(merchants.id, transactions.merchantId))
      .where(where),
  ]);
  return { rows, total };
}

export async function getTransaction(db: Db, id: string) {
  const [row] = await db
    .select({ tx: transactions, merchant: merchants })
    .from(transactions)
    .innerJoin(merchants, eq(merchants.id, transactions.merchantId))
    .where(eq(transactions.id, id));
  if (!row) return null;
  const refundRows = await db
    .select()
    .from(refunds)
    .where(eq(refunds.transactionId, id))
    .orderBy(asc(refunds.createdAt));
  return { ...row.tx, merchant: row.merchant, refunds: refundRows };
}

export type RefundErrorCode = "not_found" | "not_refundable" | "invalid_amount" | "exceeds_refundable";

export class RefundError extends Error {
  constructor(public code: RefundErrorCode, message: string) {
    super(message);
  }
}

export const RefundInput = z.object({
  transactionId: z.string().min(1),
  amount: z.number().int(),
  reason: z.string().trim().min(3, "Add a short reason").max(200),
});

/**
 * Issues a (partial) refund atomically: the transaction row is locked, so two
 * operators refunding at the same time can never exceed the original amount.
 */
export async function refundTransaction(
  db: Db,
  input: z.infer<typeof RefundInput>,
  actor: SessionUser,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(transactions)
      .where(eq(transactions.id, input.transactionId))
      .for("update");
    if (!row) throw new RefundError("not_found", "Transaction not found");
    if (row.status !== "approved" && row.status !== "partially_refunded") {
      throw new RefundError("not_refundable", `A ${row.status.replace("_", " ")} transaction can't be refunded`);
    }
    const refundable = row.amount - row.refundedAmount;
    if (input.amount <= 0) throw new RefundError("invalid_amount", "Enter an amount greater than zero");
    if (input.amount > refundable) {
      throw new RefundError("exceeds_refundable", "The amount is higher than what's left to refund");
    }

    const refundedAmount = row.refundedAmount + input.amount;
    const status = refundedAmount === row.amount ? "refunded" : "partially_refunded";
    const refundId = `re_${crypto.randomUUID().replaceAll("-", "").slice(0, 14)}`;

    await tx.insert(refunds).values({
      id: refundId,
      transactionId: row.id,
      amount: input.amount,
      reason: input.reason,
      actorEmail: actor.email,
    });
    await tx.update(transactions).set({ refundedAmount, status }).where(eq(transactions.id, row.id));
    await writeAudit(tx, {
      actor,
      action: "transaction.refunded",
      targetType: "transaction",
      targetId: row.id,
      before: { status: row.status, refundedAmount: row.refundedAmount },
      after: { status, refundedAmount, refundId, amount: input.amount, reason: input.reason },
    });
    return { refundId, status, refundedAmount };
  });
}
