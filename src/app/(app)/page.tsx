import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { VolumeChart } from "@/components/VolumeChart";
import { getDb } from "@/db/client";
import { METHOD_LABEL } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { getCurrentUser } from "@/server/auth";
import { getMetrics } from "@/server/services/metrics";

export const metadata: Metadata = { title: "Overview" };

const DAYS = 30;

/** Global KPIs are expensive aggregates: cached across users, expired by refunds via updateTag("metrics"). */
async function cachedMetrics() {
  "use cache";
  cacheTag("metrics");
  cacheLife("minutes");
  const now = new Date();
  return { metrics: await getMetrics(await getDb(), now, DAYS), endDay: now.toISOString().slice(0, 10) };
}

export default function OverviewPage() {
  return (
    <Stack spacing={3}>
      <PageHeader title="Overview" subtitle={`Last ${DAYS} days · all merchants · ARS`} />
      <Suspense fallback={<OverviewSkeleton />}>
        <Overview />
      </Suspense>
    </Stack>
  );
}

async function Overview() {
  await getCurrentUser();
  const { metrics: m, endDay } = await cachedMetrics();
  const kpis = [
    { label: "Net volume", value: formatMoney(m.netVolume), hint: "Approved minus refunds" },
    { label: "Gross volume", value: formatMoney(m.grossVolume), hint: `${m.successful.toLocaleString("en")} successful payments` },
    { label: "Approval rate", value: `${(m.approvalRate * 100).toFixed(1)}%`, hint: "Of payments with a final decision" },
    { label: "Refunded", value: formatMoney(m.refunded), hint: `${((m.refunded / Math.max(1, m.grossVolume)) * 100).toFixed(1)}% of gross` },
  ];
  const maxMethod = Math.max(1, ...m.byMethod.map((x) => x.volume));

  return (
    <Stack spacing={3}>
      <Grid container spacing={2}>
        {kpis.map((k) => (
          <Grid key={k.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Paper sx={{ p: 2.5, height: "100%" }}>
              <Typography variant="overline" color="text.secondary">
                {k.label}
              </Typography>
              <Typography sx={{ fontSize: "1.5rem", fontWeight: 700, fontVariantNumeric: "tabular-nums", my: 0.5 }}>
                {k.value}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {k.hint}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper component="section" aria-labelledby="daily-title" sx={{ p: 2.5 }}>
            <Typography id="daily-title" variant="h2" sx={{ mb: 2 }}>
              Daily approved volume
            </Typography>
            <VolumeChart daily={m.daily} days={DAYS} endDay={endDay} />
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper component="section" aria-labelledby="method-title" sx={{ p: 2.5, height: "100%" }}>
            <Typography id="method-title" variant="h2" sx={{ mb: 2 }}>
              By payment method
            </Typography>
            <Stack spacing={2.25}>
              {m.byMethod.map((x) => (
                <Box key={x.method}>
                  <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.75 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {METHOD_LABEL[x.method]}
                    </Typography>
                    <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {formatMoney(x.volume)}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={(x.volume / maxMethod) * 100}
                    aria-label={`${METHOD_LABEL[x.method]}: ${x.count} payments`}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {x.count} payments · {((x.volume / Math.max(1, m.grossVolume)) * 100).toFixed(0)}% of volume
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Stack>
  );
}

function OverviewSkeleton() {
  return (
    <Stack spacing={3}>
      <Grid container spacing={2}>
        {[0, 1, 2, 3].map((i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Skeleton variant="rounded" height={118} />
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Skeleton variant="rounded" height={260} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant="rounded" height={260} />
        </Grid>
      </Grid>
    </Stack>
  );
}
