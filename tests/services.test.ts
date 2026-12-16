import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { createMemoryDb, type Db } from "@/db/client";
import { auditLog, transactions } from "@/db/schema";
import { formatMoney, parseMoneyToCents } from "@/lib/money";
import type { SessionUser } from "@/lib/session-token";
import { listAudit } from "@/server/services/audit";
import { listFlags, updateFlag } from "@/server/services/flags";
import { getMetrics } from "@/server/services/metrics";
import {
  getTransaction,
  listTransactions,
  parseTransactionQuery,
  refundTransaction,
  RefundError,
} from "@/server/services/transactions";

const NOW = new Date("2026-12-01T15:00:00Z");
const operator: SessionUser = { email: "oscar@backoffice.test", name: "Oscar", role: "operator" };
const admin: SessionUser = { email: "ana@backoffice.test", name: "Ana", role: "admin" };

let db: Db;
beforeAll(async () => {
  db = await createMemoryDb({ now: NOW });
});

async function anyTx(status: string) {
  const { rows } = await listTransactions(db, parseTransactionQuery({ status, pageSize: "50" }));
  const tx = rows.find((r) => r.refundedAmount === 0 || status !== "approved");
  if (!tx) throw new Error(`no ${status} transaction in seed`);
  return tx;
}

describe("seed", () => {
  it("is deterministic", async () => {
    const other = await createMemoryDb({ now: NOW });
    const a = await listTransactions(db, parseTransactionQuery({}));
    const b = await listTransactions(other, parseTransactionQuery({}));
    expect(b.rows.map((r) => r.id)).toEqual(a.rows.map((r) => r.id));
    expect(a.total).toBe(640);
  });
});

describe("listTransactions", () => {
  it("falls back to defaults on bad params", () => {
    expect(parseTransactionQuery({ page: "-3", pageSize: "999", sort: "drop table", status: "nope" })).toEqual({
      q: "",
      status: undefined,
      method: undefined,
      sort: "createdAt",
      dir: "desc",
      page: 0,
      pageSize: 25,
    });
  });

  it("filters, sorts and paginates on the server", async () => {
    const q = parseTransactionQuery({ status: "declined", method: "card", sort: "amount", dir: "asc", pageSize: "10" });
    const { rows, total } = await listTransactions(db, q);
    expect(total).toBeGreaterThan(10);
    expect(rows).toHaveLength(10);
    expect(rows.every((r) => r.status === "declined" && r.method === "card")).toBe(true);
    const amounts = rows.map((r) => r.amount);
    expect(amounts).toEqual([...amounts].sort((x, y) => x - y));

    const page2 = await listTransactions(db, { ...q, page: 1 });
    expect(page2.rows[0]!.id).not.toBe(rows[0]!.id);
  });

  it("searches by merchant name and treats % literally", async () => {
    const { rows } = await listTransactions(db, parseTransactionQuery({ q: "patitas" }));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.merchant === "Pet Shop Patitas")).toBe(true);
    expect((await listTransactions(db, parseTransactionQuery({ q: "%" }))).total).toBe(0);
  });
});

describe("refundTransaction", () => {
  it("issues partial then full refunds and audits each one", async () => {
    const tx = await anyTx("approved");
    const half = Math.floor(tx.amount / 2);

    const first = await refundTransaction(db, { transactionId: tx.id, amount: half, reason: "Damaged item" }, operator);
    expect(first.status).toBe("partially_refunded");

    const second = await refundTransaction(
      db,
      { transactionId: tx.id, amount: tx.amount - half, reason: "Rest of the order" },
      operator,
    );
    expect(second).toMatchObject({ status: "refunded", refundedAmount: tx.amount });

    const detail = await getTransaction(db, tx.id);
    expect(detail?.refunds.filter((r) => r.actorEmail === operator.email)).toHaveLength(2);

    const audit = await listAudit(db, { page: 0, pageSize: 10, targetId: tx.id });
    expect(audit.rows.map((r) => r.action)).toEqual(["transaction.refunded", "transaction.refunded"]);
    expect(audit.rows[0]!.after).toMatchObject({ status: "refunded" });
  });

  it("rejects amounts over what's left, without side effects", async () => {
    const tx = await anyTx("approved");
    await expect(
      refundTransaction(db, { transactionId: tx.id, amount: tx.amount + 1, reason: "Too much" }, operator),
    ).rejects.toMatchObject({ code: "exceeds_refundable" });
    const [row] = await db.select().from(transactions).where(eq(transactions.id, tx.id));
    expect(row!.refundedAmount).toBe(0);
    const audit = await db.select().from(auditLog).where(eq(auditLog.targetId, tx.id));
    expect(audit).toHaveLength(0);
  });

  it("never lets concurrent refunds exceed the amount", async () => {
    const tx = await anyTx("approved");
    const results = await Promise.allSettled(
      [1, 2].map(() =>
        refundTransaction(db, { transactionId: tx.id, amount: tx.amount, reason: "Duplicate click" }, operator),
      ),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const [row] = await db.select().from(transactions).where(eq(transactions.id, tx.id));
    expect(row!.refundedAmount).toBe(tx.amount);
  });

  it.each(["declined", "pending"])("refuses to refund a %s transaction", async (status) => {
    const tx = await anyTx(status);
    const err = await refundTransaction(db, { transactionId: tx.id, amount: 100, reason: "Nope" }, operator).catch(
      (e) => e,
    );
    expect(err).toBeInstanceOf(RefundError);
    expect(err.code).toBe("not_refundable");
  });
});

describe("feature flags", () => {
  it("updates a flag and records before/after", async () => {
    const updated = await updateFlag(db, { key: "checkout.installments", enabled: true, rollout: 10 }, admin);
    expect(updated).toMatchObject({ enabled: true, rollout: 10, updatedBy: admin.email });

    const audit = await listAudit(db, { page: 0, pageSize: 5, targetId: "checkout.installments" });
    expect(audit.rows[0]).toMatchObject({
      action: "flag.updated",
      actorRole: "admin",
      before: { enabled: false, rollout: 0 },
      after: { enabled: true, rollout: 10 },
    });
  });

  it("does not audit a no-op save", async () => {
    const before = (await listAudit(db, { page: 0, pageSize: 1 })).total;
    const flag = (await listFlags(db)).find((f) => f.key === "payouts.instant")!;
    await updateFlag(db, { key: flag.key, enabled: flag.enabled, rollout: flag.rollout }, admin);
    expect((await listAudit(db, { page: 0, pageSize: 1 })).total).toBe(before);
  });
});

describe("metrics", () => {
  it("computes consistent KPIs for the window", async () => {
    const m = await getMetrics(db, NOW, 30);
    expect(m.successful).toBeGreaterThan(0);
    expect(m.netVolume).toBe(m.grossVolume - m.refunded);
    expect(m.approvalRate).toBeGreaterThan(0.7);
    expect(m.approvalRate).toBeLessThan(1);
    expect(m.byMethod.reduce((s, x) => s + x.volume, 0)).toBe(m.grossVolume);
    expect(m.daily.reduce((s, x) => s + x.volume, 0)).toBe(m.grossVolume);
  });
});

describe("money", () => {
  it.each([
    ["1.234,56", 123456],
    ["1234.5", 123450],
    ["1,234.56", 123456],
    ["$ 500", 50000],
    ["abc", null],
    ["", null],
    ["1.2.3", null],
  ])("parses %s", (input, cents) => {
    expect(parseMoneyToCents(input)).toBe(cents);
  });

  it("formats ARS", () => {
    expect(formatMoney(123456).replace(/\s/g, " ")).toBe("$ 1.234,56");
  });
});
