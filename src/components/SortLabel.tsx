"use client";
import TableSortLabel from "@mui/material/TableSortLabel";
import Link from "next/link";

/** Sorting via plain links: works without JS and keeps state in the URL. */
export function SortLabel({
  href,
  active,
  direction,
  children,
}: {
  href: string;
  active: boolean;
  direction: "asc" | "desc";
  children: React.ReactNode;
}) {
  return (
    <TableSortLabel component={Link} href={href} scroll={false} active={active} direction={active ? direction : "desc"}>
      {children}
    </TableSortLabel>
  );
}
