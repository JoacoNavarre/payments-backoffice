import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { Suspense } from "react";
import { MonoLink } from "@/components/MonoLink";
import { PageHeader } from "@/components/PageHeader";
import { SortLabel } from "@/components/SortLabel";
import { StatusChip } from "@/components/StatusChip";
import { TablePager } from "@/components/TablePager";
import { TransactionFilters } from "@/components/TransactionFilters";
import { getDb } from "@/db/client";
import { formatDateTime, METHOD_LABEL } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { requirePermission } from "@/server/auth";
import {
  listTransactions,
  PAGE_SIZES,
  parseTransactionQuery,
  type TransactionQuery,
} from "@/server/services/transactions";

export const metadata: Metadata = { title: "Transactions" };

export default function TransactionsPage({ searchParams }: PageProps<"/transactions">) {
  return (
    <Stack spacing={3}>
      <PageHeader title="Transactions" subtitle="Filtered, sorted and paginated on the server." />
      <Paper>
        <Suspense fallback={<TableSkeleton />}>
          {searchParams.then((sp) => (
            <TransactionsTable query={parseTransactionQuery(sp)} />
          ))}
        </Suspense>
      </Paper>
    </Stack>
  );
}

function sortHref(query: TransactionQuery, column: TransactionQuery["sort"]) {
  const dir = query.sort === column && query.dir === "desc" ? "asc" : "desc";
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.method) params.set("method", query.method);
  if (query.pageSize !== 25) params.set("pageSize", String(query.pageSize));
  if (column !== "createdAt") params.set("sort", column);
  if (dir !== "desc") params.set("dir", dir);
  const qs = params.toString();
  return qs ? `/transactions?${qs}` : "/transactions";
}

async function TransactionsTable({ query }: { query: TransactionQuery }) {
  await requirePermission("transactions:read");
  const { rows, total } = await listTransactions(await getDb(), query);

  return (
    <>
      <Box sx={{ p: 2, pb: 0 }}>
        <TransactionFilters />
      </Box>
      <TableContainer>
        <Table size="small" aria-label="Transactions" sx={{ "& td, & th": { px: { xs: 1, sm: 2 } } }}>
          <TableHead>
            <TableRow>
              <TableCell sortDirection={query.sort === "createdAt" ? query.dir : false} sx={{ display: { xs: "none", lg: "table-cell" } }}>
                <SortLabel href={sortHref(query, "createdAt")} active={query.sort === "createdAt"} direction={query.dir}>
                  Date
                </SortLabel>
              </TableCell>
              <TableCell>Transaction</TableCell>
              <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Merchant</TableCell>
              <TableCell sx={{ display: { xs: "none", xl: "table-cell" } }}>Customer</TableCell>
              <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Method</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right" sortDirection={query.sort === "amount" ? query.dir : false}>
                <SortLabel href={sortHref(query, "amount")} active={query.sort === "amount"} direction={query.dir}>
                  Amount
                </SortLabel>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} sx={{ py: 6, textAlign: "center" }}>
                  <Typography color="text.secondary">No transactions match these filters.</Typography>
                </TableCell>
              </TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell sx={{ display: { xs: "none", lg: "table-cell" }, whiteSpace: "nowrap", color: "text.secondary" }}>
                  {formatDateTime(r.createdAt)}
                </TableCell>
                <TableCell>
                  <MonoLink href={`/transactions/${r.id}`}>{r.id}</MonoLink>
                  {/* On small screens the date and merchant columns are hidden: show them here. */}
                  <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "block", lg: "none" } }}>
                    {formatDateTime(r.createdAt)}
                    <Box component="span" sx={{ display: { sm: "none" } }}> · {r.merchant}</Box>
                  </Typography>
                </TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" }, whiteSpace: "nowrap" }}>{r.merchant}</TableCell>
                <TableCell sx={{ display: { xs: "none", xl: "table-cell" }, color: "text.secondary" }}>{r.customerEmail}</TableCell>
                <TableCell sx={{ display: { xs: "none", lg: "table-cell" }, whiteSpace: "nowrap" }}>{METHOD_LABEL[r.method]}</TableCell>
                <TableCell>
                  <StatusChip status={r.status} />
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: "nowrap", fontWeight: 500 }}>
                  {formatMoney(r.amount, r.currency)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePager total={total} page={query.page} pageSize={query.pageSize} pageSizes={PAGE_SIZES} />
    </>
  );
}

function TableSkeleton() {
  return (
    <Box sx={{ p: 2 }}>
      <Skeleton variant="rounded" height={40} sx={{ mb: 2 }} />
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} height={36} />
      ))}
    </Box>
  );
}
