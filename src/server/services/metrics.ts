import { and, gte, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { transactions, type PaymentMethod } from "@/db/schema";

export interface Metrics {
  windowDays: number;
  grossVolume: number;
  netVolume: number;
  refunded: number;
  successful: number;
  approvalRate: number;
  byMethod: { method: PaymentMethod; volume: number; count: number }[];
  daily: { day: string; volume: number }[];
}

/** KPIs over the last `days` days. "Successful" = approved, including later refunds. */
export async function getMetrics(db: Db, now: Date, days = 30): Promise<Metrics> {
  const since = new Date(now.getTime() - days * 86_400_000);
  const success = sql`${transactions.status} in ('approved', 'partially_refunded', 'refunded')`;
  const window = and(gte(transactions.createdAt, since));

  const [[totals], byMethod, daily] = await Promise.all([
    db
      .select({
        gross: sql<number>`coalesce(sum(${transactions.amount}) filter (where ${success}), 0)::bigint`,
        refunded: sql<number>`coalesce(sum(${transactions.refundedAmount}), 0)::bigint`,
        successful: sql<number>`count(*) filter (where ${success})::int`,
        decided: sql<number>`count(*) filter (where ${transactions.status} <> 'pending')::int`,
      })
      .from(transactions)
      .where(window),
    db
      .select({
        method: transactions.method,
        volume: sql<number>`coalesce(sum(${transactions.amount}), 0)::bigint`,
        count: sql<number>`count(*)::int`,
      })
      .from(transactions)
      .where(and(window, success))
      .groupBy(transactions.method),
    db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${transactions.createdAt} at time zone 'America/Argentina/Buenos_Aires'), 'YYYY-MM-DD')`,
        volume: sql<number>`coalesce(sum(${transactions.amount}), 0)::bigint`,
      })
      .from(transactions)
      .where(and(window, success))
      .groupBy(sql`1`)
      .orderBy(sql`1`),
  ]);

  const gross = Number(totals?.gross ?? 0);
  const refunded = Number(totals?.refunded ?? 0);
  const decided = totals?.decided ?? 0;
  return {
    windowDays: days,
    grossVolume: gross,
    refunded,
    netVolume: gross - refunded,
    successful: totals?.successful ?? 0,
    approvalRate: decided ? (totals?.successful ?? 0) / decided : 0,
    byMethod: byMethod
      .map((m) => ({ method: m.method, volume: Number(m.volume), count: m.count }))
      .sort((a, b) => b.volume - a.volume),
    daily: daily.map((d) => ({ day: d.day, volume: Number(d.volume) })),
  };
}
