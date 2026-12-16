export const ROLES = ["viewer", "operator", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "transactions:read",
  "transactions:refund",
  "flags:read",
  "flags:write",
  "audit:read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Single source of truth for who can do what. UI, proxy and actions all read it. */
const MATRIX: Record<Role, readonly Permission[]> = {
  viewer: ["transactions:read", "flags:read"],
  operator: ["transactions:read", "transactions:refund", "flags:read"],
  admin: PERMISSIONS,
};

export function can(role: Role, permission: Permission): boolean {
  return MATRIX[role].includes(permission);
}

export function permissionsOf(role: Role): readonly Permission[] {
  return MATRIX[role];
}

/** Route prefix → permission needed to open it. Checked in proxy.ts and in each page. */
export const ROUTE_PERMISSIONS: [prefix: string, permission: Permission][] = [
  ["/transactions", "transactions:read"],
  ["/flags", "flags:read"],
  ["/audit", "audit:read"],
];

export function permissionForPath(pathname: string): Permission | null {
  const match = ROUTE_PERMISSIONS.find(
    ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  return match?.[1] ?? null;
}
