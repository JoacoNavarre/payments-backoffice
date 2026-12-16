import { sql } from "drizzle-orm";
import type { Db } from "./client";
import {
  auditLog,
  featureFlags,
  merchants,
  refunds,
  transactions,
  type PaymentMethod,
  type TxStatus,
} from "./schema";

/** Small deterministic PRNG so every seed produces the same demo data. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weighted<T>(rand: () => number, entries: [T, number][]): T {
  let r = rand() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [value, w] of entries) {
    if ((r -= w) <= 0) return value;
  }
  return entries[entries.length - 1]![0];
}

const id = (rand: () => number, prefix: string) =>
  `${prefix}_${Array.from({ length: 14 }, () => Math.floor(rand() * 36).toString(36)).join("")}`;

/** Fictional merchants. */
export const SEED_MERCHANTS = [
  { id: "m_esquina", name: "Panadería La Esquina", category: "Food & drink" },
  { id: "m_norte", name: "Ferretería Norte", category: "Hardware" },
  { id: "m_pilates", name: "Estudio Pilates Sur", category: "Fitness" },
  { id: "m_vinoteca", name: "Vinoteca Malbec & Co", category: "Food & drink" },
  { id: "m_techstore", name: "TechStore Rosario", category: "Electronics" },
  { id: "m_optica", name: "Óptica Central", category: "Health" },
  { id: "m_kiosco", name: "Kiosco 24h Belgrano", category: "Convenience" },
  { id: "m_farmacia", name: "Farmacia del Barrio", category: "Health" },
  { id: "m_vivero", name: "Vivero Jardín Verde", category: "Home & garden" },
  { id: "m_patitas", name: "Pet Shop Patitas", category: "Pets" },
  { id: "m_bici", name: "Bicicletería Ruta 2", category: "Sports" },
  { id: "m_libros", name: "Librería El Faro", category: "Books" },
];

const FIRST = ["ana", "bruno", "carla", "diego", "eva", "facundo", "gabi", "hernan", "ines", "julian", "lucia", "martin", "nadia", "pablo", "sofia", "tomas"];
const DOMAINS = ["mail.test", "correo.test", "example.com"];
const BRANDS: [string, string][] = [["Visa", "4"], ["Mastercard", "5"], ["Amex", "3"]];
const DECLINES = ["card_declined", "insufficient_funds", "expired_card", "do_not_honor"];

export const SEED_FLAGS = [
  { key: "checkout.mercado_pago", description: "Offer Mercado Pago at checkout", enabled: true, rollout: 100 },
  { key: "checkout.bank_transfer", description: "Offer bank transfer (CVU/CBU) at checkout", enabled: true, rollout: 100 },
  { key: "checkout.installments", description: "Interest-free installments for card payments", enabled: false, rollout: 0 },
  { key: "risk.3ds_challenge", description: "Force a 3-D Secure challenge on high-risk cards", enabled: true, rollout: 25 },
  { key: "payouts.instant", description: "Instant payouts to merchant bank accounts", enabled: false, rollout: 0 },
];

export async function seed(db: Db, opts: { now: Date; count?: number; days?: number }) {
  const rand = mulberry32(20261214);
  const count = opts.count ?? 640;
  const days = opts.days ?? 90;
  const nowMs = opts.now.getTime();

  await db.insert(merchants).values(SEED_MERCHANTS).onConflictDoNothing();

  const txRows: (typeof transactions.$inferInsert)[] = [];
  const refundRows: (typeof refunds.$inferInsert)[] = [];

  for (let i = 0; i < count; i++) {
    const merchant = SEED_MERCHANTS[Math.floor(rand() * SEED_MERCHANTS.length)]!;
    const method = weighted<PaymentMethod>(rand, [["card", 55], ["mercado_pago", 30], ["bank_transfer", 15]]);
    const status = weighted<TxStatus>(rand, [
      ["approved", 80],
      ["declined", method === "card" ? 13 : 6],
      ["pending", method === "bank_transfer" ? 8 : 2],
      ["refunded", 3],
      ["partially_refunded", 2],
    ]);
    // Skewed towards smaller tickets: ARS 1.500 – 450.000.
    const amount = Math.round((1_500 + Math.pow(rand(), 2.2) * 448_500)) * 100;
    // More recent days are busier.
    const createdAt = new Date(nowMs - Math.pow(rand(), 1.3) * days * 86_400_000);
    const name = FIRST[Math.floor(rand() * FIRST.length)]!;
    const customerEmail = `${name}${Math.floor(rand() * 90 + 10)}@${DOMAINS[Math.floor(rand() * DOMAINS.length)]}`;

    let reference: string;
    if (method === "card") {
      const [brand] = BRANDS[Math.floor(rand() * BRANDS.length)]!;
      reference = `${brand} •••• ${String(Math.floor(rand() * 10_000)).padStart(4, "0")}`;
    } else if (method === "mercado_pago") {
      reference = `Mercado Pago · ${customerEmail.slice(0, 2)}***@${customerEmail.split("@")[1]}`;
    } else {
      reference = "Bank transfer · CVU";
    }

    const txId = id(rand, "tx");
    let refundedAmount = 0;
    if (status === "refunded" || status === "partially_refunded") {
      refundedAmount =
        status === "refunded" ? amount : Math.round((amount * (0.2 + rand() * 0.5)) / 100) * 100;
      refundRows.push({
        id: id(rand, "re"),
        transactionId: txId,
        amount: refundedAmount,
        reason: status === "refunded" ? "Customer returned the order" : "Partial return",
        actorEmail: "system@seed",
        createdAt: new Date(createdAt.getTime() + 2 * 86_400_000 > nowMs ? nowMs : createdAt.getTime() + 2 * 86_400_000),
      });
    }

    txRows.push({
      id: txId,
      merchantId: merchant.id,
      customerEmail,
      amount,
      refundedAmount,
      currency: "ARS",
      method,
      status,
      reference,
      declineReason: status === "declined" ? DECLINES[Math.floor(rand() * DECLINES.length)]! : null,
      createdAt,
    });
  }

  for (let i = 0; i < txRows.length; i += 200) {
    await db.insert(transactions).values(txRows.slice(i, i + 200)).onConflictDoNothing();
  }
  if (refundRows.length) await db.insert(refunds).values(refundRows).onConflictDoNothing();

  await db
    .insert(featureFlags)
    .values(SEED_FLAGS.map((f) => ({ ...f, updatedBy: "system@seed", updatedAt: opts.now })))
    .onConflictDoNothing();

  const [{ n } = { n: 0 }] = await db.select({ n: sql<number>`count(*)::int` }).from(auditLog);
  if (n === 0) {
    await db.insert(auditLog).values({
      actorEmail: "system@seed",
      actorRole: "system",
      action: "database.seeded",
      targetType: "database",
      targetId: "demo",
      before: null,
      after: { transactions: txRows.length, merchants: SEED_MERCHANTS.length },
      createdAt: opts.now,
    });
  }
}
