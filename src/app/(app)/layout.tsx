import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Suspense } from "react";
import { signOut } from "@/app/actions";
import { AppShell } from "@/components/AppShell";
import { NavList, type NavItem } from "@/components/NavList";
import { RoleChip } from "@/components/RoleChip";
import { can } from "@/lib/rbac";
import { getCurrentUser } from "@/server/auth";

/** The shell is static; only the role-dependent nav and the account box stream in. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      nav={
        <Suspense fallback={<NavSkeleton />}>
          <Nav />
        </Suspense>
      }
      account={
        <Suspense fallback={<Skeleton height={56} />}>
          <Account />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}

async function Nav() {
  const user = await getCurrentUser();
  const items: NavItem[] = [{ href: "/", label: "Overview", icon: "dashboard" }];
  if (can(user.role, "transactions:read")) items.push({ href: "/transactions", label: "Transactions", icon: "transactions" });
  if (can(user.role, "flags:read")) items.push({ href: "/flags", label: "Feature flags", icon: "flags" });
  if (can(user.role, "audit:read")) items.push({ href: "/audit", label: "Audit log", icon: "audit" });
  return <NavList items={items} />;
}

async function Account() {
  const user = await getCurrentUser();
  return (
    <Stack spacing={1.25}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <div style={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
            {user.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap component="p">
            {user.email}
          </Typography>
        </div>
        <RoleChip role={user.role} />
      </Stack>
      <form action={signOut}>
        <Button type="submit" size="small" variant="outlined" fullWidth>
          Sign out
        </Button>
      </form>
    </Stack>
  );
}

function NavSkeleton() {
  return (
    <Stack spacing={1}>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} variant="rounded" height={36} />
      ))}
    </Stack>
  );
}
