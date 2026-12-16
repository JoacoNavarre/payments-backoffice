import type { SessionUser } from "./session-token";

/** Demo accounts. A real deployment would plug in SSO / an identity provider here. */
export const DEMO_USERS: (SessionUser & { blurb: string })[] = [
  { email: "ana@backoffice.test", name: "Ana Admin", role: "admin", blurb: "Everything, including feature flags and the audit log" },
  { email: "oscar@backoffice.test", name: "Oscar Operator", role: "operator", blurb: "Read transactions and issue refunds" },
  { email: "valeria@backoffice.test", name: "Valeria Viewer", role: "viewer", blurb: "Read-only access" },
];
