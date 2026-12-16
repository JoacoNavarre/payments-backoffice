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
import { z } from "zod";
import { AuditChanges } from "@/components/AuditChanges";
import { MonoLink } from "@/components/MonoLink";
import { PageHeader } from "@/components/PageHeader";
import { TablePager } from "@/components/TablePager";
import { getDb } from "@/db/client";
import { formatDateTime } from "@/lib/labels";
import { requirePermission } from "@/server/auth";
import { listAudit } from "@/server/services/audit";
import { PAGE_SIZES } from "@/server/services/transactions";

export const metadata: Metadata = { title: "Audit log" };

const Query = z.object({
  page: z.coerce.number().int().min(0).catch(0),
  pageSize: z.coerce.number().refine((n) => (PAGE_SIZES as readonly number[]).includes(n)).catch(25),
});

export default function AuditPage({ searchParams }: PageProps<"/audit">) {
  return (
    <Stack spacing={3}>
      <PageHeader title="Audit log" subtitle="Append-only record of every privileged action." />
      <Paper>
        <Suspense fallback={<Skeleton variant="rounded" height={420} />}>
          {searchParams.then((sp) => (
            <AuditTable {...Query.parse({ page: sp.page, pageSize: sp.pageSize })} />
          ))}
        </Suspense>
      </Paper>
    </Stack>
  );
}

async function AuditTable({ page, pageSize }: { page: number; pageSize: number }) {
  await requirePermission("audit:read");
  const { rows, total } = await listAudit(await getDb(), { page, pageSize });
  return (
    <>
      <TableContainer>
        <Table size="small" aria-label="Audit log">
          <TableHead>
            <TableRow>
              <TableCell>Time</TableCell>
              <TableCell>Actor</TableCell>
              <TableCell>Action</TableCell>
              <TableCell>Target</TableCell>
              <TableCell sx={{ minWidth: 260 }}>Changes</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id} sx={{ verticalAlign: "top" }}>
                <TableCell sx={{ whiteSpace: "nowrap", color: "text.secondary" }}>{formatDateTime(r.createdAt)}</TableCell>
                <TableCell>
                  <Typography variant="body2">{r.actorEmail}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ textTransform: "capitalize" }}>
                    {r.actorRole}
                  </Typography>
                </TableCell>
                <TableCell sx={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 13, whiteSpace: "nowrap" }}>
                  {r.action}
                </TableCell>
                <TableCell sx={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 13 }}>
                  {r.targetType === "transaction" ? (
                    <MonoLink href={`/transactions/${r.targetId}`}>{r.targetId}</MonoLink>
                  ) : (
                    r.targetId
                  )}
                </TableCell>
                <TableCell>
                  <AuditChanges before={r.before} after={r.after} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePager total={total} page={page} pageSize={pageSize} pageSizes={PAGE_SIZES} />
    </>
  );
}
