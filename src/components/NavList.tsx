"use client";
import DashboardOutlined from "@mui/icons-material/DashboardOutlined";
import FlagOutlined from "@mui/icons-material/FlagOutlined";
import HistoryOutlined from "@mui/icons-material/HistoryOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  dashboard: DashboardOutlined,
  transactions: ReceiptLongOutlined,
  flags: FlagOutlined,
  audit: HistoryOutlined,
};

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS };

export function NavList({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <List dense disablePadding>
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        const Icon = ICONS[item.icon];
        return (
          <ListItemButton
            key={item.href}
            component={Link}
            href={item.href}
            selected={active}
            aria-current={active ? "page" : undefined}
            sx={{ borderRadius: 2, mb: 0.5, py: 1 }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>
              <Icon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={item.label} slotProps={{ primary: { sx: { fontWeight: 500 } } }} />
          </ListItemButton>
        );
      })}
    </List>
  );
}
