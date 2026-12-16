import Alert from "@mui/material/Alert";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import type { Metadata } from "next";
import { Suspense } from "react";
import { saveFlag } from "@/app/actions";
import { FlagRow } from "@/components/FlagRow";
import { PageHeader } from "@/components/PageHeader";
import { getDb } from "@/db/client";
import { can } from "@/lib/rbac";
import { requirePermission } from "@/server/auth";
import { listFlags } from "@/server/services/flags";

export const metadata: Metadata = { title: "Feature flags" };

export default function FlagsPage() {
  return (
    <Stack spacing={3}>
      <PageHeader title="Feature flags" subtitle="Turn checkout features on or off and roll them out gradually." />
      <Suspense fallback={<Skeleton variant="rounded" height={420} />}>
        <Flags />
      </Suspense>
    </Stack>
  );
}

async function Flags() {
  const user = await requirePermission("flags:read");
  const flags = await listFlags(await getDb());
  const readOnly = !can(user.role, "flags:write");
  return (
    <Stack spacing={2}>
      {readOnly && (
        <Alert severity="info" role="status">
          Read-only: only admins can change feature flags.
        </Alert>
      )}
      <Paper>
        <Stack divider={<Divider flexItem />}>
          {flags.map((f) => (
            <FlagRow
              key={f.key}
              flag={{ ...f, updatedAt: f.updatedAt.toISOString() }}
              action={saveFlag}
              readOnly={readOnly}
            />
          ))}
        </Stack>
      </Paper>
    </Stack>
  );
}
