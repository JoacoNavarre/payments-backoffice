import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { formatMoney } from "@/lib/money";

/** Dependency-free SVG bar chart: renders on the server, zero client JS. */
export function VolumeChart({ daily, days, endDay }: { daily: { day: string; volume: number }[]; days: number; endDay: string }) {
  const byDay = new Map(daily.map((d) => [d.day, d.volume]));
  const end = new Date(`${endDay}T12:00:00Z`);
  const series = Array.from({ length: days }, (_, i) => {
    const d = new Date(end.getTime() - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day: d, volume: byDay.get(d) ?? 0 };
  });
  const max = Math.max(1, ...series.map((s) => s.volume));
  const W = 600;
  const H = 160;
  const gap = 3;
  const bw = W / days - gap;
  const label = (day: string) =>
    new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
  const total = series.reduce((s, d) => s + d.volume, 0);

  return (
    <Box>
      <Box
        component="svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Daily approved volume over the last ${days} days, ${formatMoney(total)} in total. Highest day ${formatMoney(max)}.`}
        sx={{ width: "100%", height: 180, display: "block", color: "primary.main" }}
      >
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={0} x2={W} y1={H * f} y2={H * f} stroke="currentColor" strokeOpacity={0.08} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        ))}
        {series.map((s, i) => {
          const h = Math.max(s.volume ? 2 : 0, (s.volume / max) * (H - 4));
          return (
            <rect key={s.day} x={i * (bw + gap)} y={H - h} width={bw} height={h} rx={2} fill="currentColor" fillOpacity={0.85}>
              <title>{`${label(s.day)}: ${formatMoney(s.volume)}`}</title>
            </rect>
          );
        })}
      </Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 1 }}>
        {[series[0]!, series[Math.floor(days / 2)]!, series[days - 1]!].map((s) => (
          <Typography key={s.day} variant="caption" color="text.secondary">
            {label(s.day)}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}
