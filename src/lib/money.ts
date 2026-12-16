export function formatMoney(cents: number, currency = "ARS"): string {
  return new Intl.NumberFormat(currency === "ARS" ? "es-AR" : "en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

/** "1.234,56", "1234.56" or "1234" → cents. Returns null when it isn't a valid amount. */
export function parseMoneyToCents(input: string): number | null {
  const s = input.trim().replace(/\s|\$/g, "");
  if (!s) return null;
  // Treat the last "," or "." followed by 1-2 digits as the decimal separator.
  const m = s.match(/^(\d{1,3}(?:[.,]\d{3})*|\d+)(?:[.,](\d{1,2}))?$/);
  if (!m) return null;
  const whole = Number(m[1]!.replace(/[.,]/g, ""));
  const frac = Number((m[2] ?? "0").padEnd(2, "0"));
  const cents = whole * 100 + frac;
  return Number.isSafeInteger(cents) ? cents : null;
}
