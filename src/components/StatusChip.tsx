import Chip from "@mui/material/Chip";
import type { TxStatus } from "@/db/schema";
import { STATUS_LABEL } from "@/lib/labels";

const COLOR = {
  approved: "success",
  declined: "error",
  pending: "warning",
  partially_refunded: "info",
  refunded: "default",
} as const;

export function StatusChip({ status }: { status: TxStatus }) {
  return <Chip size="small" label={STATUS_LABEL[status]} color={COLOR[status]} variant="outlined" />;
}
