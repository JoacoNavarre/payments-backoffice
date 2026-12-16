import ArrowBack from "@mui/icons-material/ArrowBack";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { issueRefund } from "@/app/actions";
import { AuditChanges } from "@/components/AuditChanges";
import { RefundForm } from "@/components/RefundForm";
import { StatusChip } from "@/components/StatusChip";
import { getDb } from "@/db/client";
import { DECLINE_LABEL, formatDateTime, METHOD_LABEL } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { can } from "@/lib/rbac";
import { requirePermission } from "@/server/auth";
import { listAudit } from "@/server/services/audit";
import { getTransaction } from "@/server/services/transactions";

export const metadata: Metadata = { title: "Transaction" };

export default function TransactionPage({ params }: PageProps<"/transactions/[id]">) {
  return (
    <Stack spacing={3}>
      <div>
        <Button href="/transactions" startIcon={<ArrowBack />} size="small" sx={{ ml: -1 }}>
          Transactions
        </Button>
      </div>
      <Suspense fallback={<DetailSkeleton />}>
        {params.then(({ id }) => (
          <TransactionDetail id={id} />
        ))}
      </Suspense>
    </Stack>
  );
}

async function TransactionDetail({ id }: { id: string }) {
  const user = await requirePermission("transactions:read");
  const db = await getDb();
  const tx = await getTransaction(db, id);
  if (!tx) notFound();

  const canAudit = can(user.role, "audit:read");
  const activity = canAudit ? await listAudit(db, { page: 0, pageSize: 20, targetId: tx.id }) : null;
  const refundable = tx.amount - tx.refundedAmount;
  const isRefundableStatus = tx.status === "approved" || tx.status === "partially_refunded";

  const fields: [string, React.ReactNode][] = [
    ["Merchant", `${tx.merchant.name} · ${tx.merchant.category}`],
    ["Customer", tx.customerEmail],
    ["Method", METHOD_LABEL[tx.method]],
    ["Paid with", tx.reference],
    ["Created", formatDateTime(tx.createdAt)],
    ["Refunded", formatMoney(tx.refundedAmount, tx.currency)],
    ["Left to refund", isRefundableStatus ? formatMoney(refundable, tx.currency) : "—"],
  ];
  if (tx.declineReason) fields.push(["Decline reason", DECLINE_LABEL[tx.declineReason] ?? tx.declineReason]);

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", gap: 2 }}>
        <div>
          <Typography variant="overline" color="text.secondary">
            Transaction
          </Typography>
          <Typography variant="h1" sx={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: { xs: "1.1rem", sm: "1.4rem" } }}>
            {tx.id}
          </Typography>
        </div>
        <Stack sx={{ alignItems: { sm: "flex-end" } }} spacing={0.5}>
          <Typography sx={{ fontSize: "1.75rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {formatMoney(tx.amount, tx.currency)}
          </Typography>
          <StatusChip status={tx.status} />
        </Stack>
      </Stack>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2}>
            <Paper component="section" aria-labelledby="details-title" sx={{ p: 2.5 }}>
              <Typography id="details-title" variant="h2" sx={{ mb: 2 }}>
                Details
              </Typography>
              <Box component="dl" sx={{ m: 0, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "160px 1fr" }, rowGap: 1.25, columnGap: 2 }}>
                {fields.map(([k, v]) => (
                  <Box key={k} sx={{ display: "contents" }}>
                    <Typography component="dt" variant="body2" color="text.secondary">
                      {k}
                    </Typography>
                    <Typography component="dd" variant="body2" sx={{ m: 0, mb: { xs: 1, sm: 0 }, fontVariantNumeric: "tabular-nums" }}>
                      {v}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Paper>

            <Paper component="section" aria-labelledby="refunds-title">
              <Typography id="refunds-title" variant="h2" sx={{ p: 2.5, pb: 1 }}>
                Refunds
              </Typography>
              {tx.refunds.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ px: 2.5, pb: 2.5 }}>
                  No refunds yet.
                </Typography>
              ) : (
                <Box sx={{ overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Date</TableCell>
                        <TableCell>Reason</TableCell>
                        <TableCell>By</TableCell>
                        <TableCell align="right">Amount</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {tx.refunds.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDateTime(r.createdAt)}</TableCell>
                          <TableCell>{r.reason}</TableCell>
                          <TableCell sx={{ color: "text.secondary" }}>{r.actorEmail}</TableCell>
                          <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                            {formatMoney(r.amount, tx.currency)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              )}
            </Paper>

            {activity && (
              <Paper component="section" aria-labelledby="activity-title" sx={{ p: 2.5 }}>
                <Typography id="activity-title" variant="h2" sx={{ mb: 2 }}>
                  Audit trail
                </Typography>
                {activity.rows.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No privileged actions on this transaction.
                  </Typography>
                ) : (
                  <Stack divider={<Divider flexItem />} spacing={1.5}>
                    {activity.rows.map((a) => (
                      <div key={a.id}>
                        <Typography variant="body2" sx={{ mb: 0.75 }}>
                          <strong>{a.action}</strong> by {a.actorEmail}{" "}
                          <Typography component="span" variant="body2" color="text.secondary">
                            · {formatDateTime(a.createdAt)}
                          </Typography>
                        </Typography>
                        <AuditChanges before={a.before} after={a.after} />
                      </div>
                    ))}
                  </Stack>
                )}
              </Paper>
            )}
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper component="section" aria-labelledby="refund-title" sx={{ p: 2.5, position: { md: "sticky" }, top: { md: 24 } }}>
            <Typography id="refund-title" variant="h2" sx={{ mb: 2 }}>
              Issue a refund
            </Typography>
            {!can(user.role, "transactions:refund") ? (
              <Alert severity="info" role="status">
                Your role ({user.role}) can view transactions but not refund them.
              </Alert>
            ) : !isRefundableStatus ? (
              <Alert severity="info" role="status">
                {tx.status === "refunded" ? "This transaction is fully refunded." : `A ${tx.status} transaction can't be refunded.`}
              </Alert>
            ) : (
              <RefundForm action={issueRefund.bind(null, tx.id)} refundable={refundable} currency={tx.currency} />
            )}
          </Paper>
        </Grid>
      </Grid>
    </Stack>
  );
}

function DetailSkeleton() {
  return (
    <Stack spacing={3}>
      <Skeleton variant="rounded" height={64} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Skeleton variant="rounded" height={280} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant="rounded" height={280} />
        </Grid>
      </Grid>
    </Stack>
  );
}
