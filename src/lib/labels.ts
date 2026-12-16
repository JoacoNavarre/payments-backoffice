import type { PaymentMethod, TxStatus } from "@/db/schema";

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  card: "Card",
  mercado_pago: "Mercado Pago",
  bank_transfer: "Bank transfer",
};

export const STATUS_LABEL: Record<TxStatus, string> = {
  approved: "Approved",
  declined: "Declined",
  pending: "Pending",
  partially_refunded: "Partially refunded",
  refunded: "Refunded",
};

export const DECLINE_LABEL: Record<string, string> = {
  card_declined: "Card declined by issuer",
  insufficient_funds: "Insufficient funds",
  expired_card: "Expired card",
  do_not_honor: "Do not honor",
};

export function formatDateTime(d: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date(d));
}
