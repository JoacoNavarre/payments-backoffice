"use client";
import TablePagination from "@mui/material/TablePagination";
import { useQueryUpdater } from "./useQueryUpdater";

export function TablePager({
  total,
  page,
  pageSize,
  pageSizes,
}: {
  total: number;
  page: number;
  pageSize: number;
  pageSizes: readonly number[];
}) {
  const { update } = useQueryUpdater();
  return (
    <TablePagination
      component="div"
      count={total}
      page={Math.min(page, Math.max(0, Math.ceil(total / pageSize) - 1))}
      rowsPerPage={pageSize}
      rowsPerPageOptions={[...pageSizes]}
      labelRowsPerPage="Rows"
      sx={{ "& .MuiTablePagination-toolbar": { flexWrap: "wrap", rowGap: 0.5 } }}
      onPageChange={(_, p) => update({ page: p ? String(p) : null }, { resetPage: false })}
      onRowsPerPageChange={(e) => update({ pageSize: e.target.value === "25" ? null : e.target.value })}
    />
  );
}
