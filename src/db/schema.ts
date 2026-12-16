import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const PAYMENT_METHODS = ["card", "mercado_pago", "bank_transfer"] as const;
export const TX_STATUSES = [
  "approved",
  "declined",
  "pending",
  "partially_refunded",
  "refunded",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type TxStatus = (typeof TX_STATUSES)[number];

export const merchants = pgTable("merchants", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
});

/** Money is integer cents. */
export const transactions = pgTable(
  "transactions",
  {
    id: text("id").primaryKey(),
    merchantId: text("merchant_id")
      .notNull()
      .references(() => merchants.id),
    customerEmail: text("customer_email").notNull(),
    amount: integer("amount").notNull(),
    refundedAmount: integer("refunded_amount").notNull().default(0),
    currency: text("currency").notNull().default("ARS"),
    method: text("method", { enum: PAYMENT_METHODS }).notNull(),
    status: text("status", { enum: TX_STATUSES }).notNull(),
    /** Masked display reference, e.g. "Visa •••• 4242". Never raw card data. */
    reference: text("reference").notNull(),
    declineReason: text("decline_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("transactions_created_at_idx").on(t.createdAt),
    index("transactions_status_idx").on(t.status),
    index("transactions_merchant_idx").on(t.merchantId),
  ],
);

export const refunds = pgTable(
  "refunds",
  {
    id: text("id").primaryKey(),
    transactionId: text("transaction_id")
      .notNull()
      .references(() => transactions.id),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    actorEmail: text("actor_email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("refunds_transaction_idx").on(t.transactionId)],
);

export const featureFlags = pgTable("feature_flags", {
  key: text("key").primaryKey(),
  description: text("description").notNull(),
  enabled: boolean("enabled").notNull().default(false),
  /** Percentage of traffic (0-100) that sees the flag when enabled. */
  rollout: integer("rollout").notNull().default(100),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: text("updated_by").notNull(),
});

/** Append-only: every privileged action writes one row. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: serial("id").primaryKey(),
    actorEmail: text("actor_email").notNull(),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    before: jsonb("before").$type<Record<string, unknown> | null>(),
    after: jsonb("after").$type<Record<string, unknown> | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_created_at_idx").on(t.createdAt)],
);
