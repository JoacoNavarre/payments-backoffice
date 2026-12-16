import Box from "@mui/material/Box";
import { formatMoney } from "@/lib/money";

/** Compact "key: before → after" view of an audit entry. */
export function AuditChanges({
  before,
  after,
}: {
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}) {
  const keys = Array.from(new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]));
  // Money fields are stored in cents; show them as currency.
  const fmt = (k: string, v: unknown) =>
    v === undefined
      ? "—"
      : typeof v === "number" && /amount$/i.test(k)
        ? formatMoney(v)
        : typeof v === "string"
          ? v
          : JSON.stringify(v);
  return (
    <Box component="dl" sx={{ m: 0, display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 1.5, rowGap: 0.25, fontSize: 13 }}>
      {keys.map((k) => {
        const b = before?.[k];
        const a = after?.[k];
        return (
          <Box key={k} sx={{ display: "contents" }}>
            <Box component="dt" sx={{ color: "text.secondary" }}>
              {k}
            </Box>
            <Box component="dd" sx={{ m: 0, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", wordBreak: "break-word" }}>
              {before && k in before ? (
                <>
                  <Box component="span" sx={{ color: "text.secondary", textDecoration: "line-through" }}>
                    {fmt(k, b)}
                  </Box>
                  {" → "}
                </>
              ) : null}
              {fmt(k, a)}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
