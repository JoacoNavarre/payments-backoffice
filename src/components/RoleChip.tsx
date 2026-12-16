import Chip from "@mui/material/Chip";
import type { Role } from "@/lib/rbac";

const COLORS = { admin: "secondary", operator: "primary", viewer: "default" } as const;

export function RoleChip({ role }: { role: Role }) {
  return <Chip size="small" variant="outlined" label={role} color={COLORS[role]} sx={{ textTransform: "capitalize" }} />;
}
