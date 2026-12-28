# Payments Backoffice

An internal tool for a payments company: support and ops staff review transactions, issue refunds, manage checkout feature flags and read the audit log. Access depends on the user's role.

**Live demo:** https://payments-backoffice.vercel.app (pick Admin, Operator or Viewer on the sign-in page; no password)

**Stack:** Next.js 16 (App Router, Partial Prerendering, Server Actions, `proxy.ts`) · React 19 · MUI 9 · Drizzle ORM · Postgres (Neon) or embedded PGlite · Zod · jose · Vitest · GitHub Actions · Vercel

<p>
  <img src="docs/transaction.png" alt="Transaction detail with refund form, refund history and audit trail" width="720">
</p>

## What it shows

- **Role-based access, enforced three times.** One permission matrix (`src/lib/rbac.ts`) drives `proxy.ts` (redirects), every page (`requirePermission`) and every Server Action (`assertPermission`). Hiding a button is UX, not security: a viewer calling the refund action directly gets rejected.
- **Safe money operations.** Partial and full refunds run in one transaction that locks the row (`SELECT … FOR UPDATE`), so concurrent refunds can't exceed the original amount. A test proves it. Money is integer cents end to end.
- **Audit log by design.** Every privileged write stores who, what, and a before/after diff in the same transaction. Admins see it globally and per transaction.
- **Server-side data tables.** Search, filters, sorting and pagination run in SQL. State lives in the URL, so links are shareable and the back button works. Sorting uses plain links and works without JavaScript.
- **Next.js 16 rendering.** Every route has a static shell (sidebar, headings, skeletons) and streams session-dependent content behind `<Suspense>`. Overview KPIs are cached across users with `"use cache"` and expired with `updateTag` the moment a refund lands.
- **Zero-config database.** Without `DATABASE_URL` the app boots an embedded Postgres (PGlite), runs the real migrations and loads deterministic demo data. The same code runs on Neon in production, and the tests run against real Postgres semantics.
- **Spec-driven with AI agents.** `SPEC.md` plus Claude Code subagents in `.claude/agents/` (architect → backend → frontend → devops → reviewer).

## Roles

Sign in with a demo account:

| | Viewer | Operator | Admin |
|---|:-:|:-:|:-:|
| See overview and transactions | ✓ | ✓ | ✓ |
| Issue refunds | | ✓ | ✓ |
| See feature flags | ✓ | ✓ | ✓ |
| Change feature flags | | | ✓ |
| Read the audit log | | | ✓ |

<p>
  <img src="docs/overview.png" alt="Overview with KPIs, daily volume chart and split by payment method" width="49%">
  <img src="docs/flags.png" alt="Feature flags with toggles and rollout sliders" width="49%">
</p>
<p>
  <img src="docs/transactions.png" alt="Transactions table filtered by card and sorted by amount" width="49%">
  <img src="docs/audit.png" alt="Audit log with before and after values" width="49%">
</p>

## Architecture

```
Browser ──► proxy.ts ──► Server Components ──► services (src/server/services) ──► Drizzle ──► Postgres / PGlite
            (session +      (requirePermission,      pure functions, take `db`,
             route check)    <Suspense> streaming)    transactions + audit log
                          └► Server Actions ─────────┘
                             (assertPermission → Zod → service → updateTag)
```

```
src/
  app/(app)/        overview, transactions, transactions/[id], flags, audit
  app/login/        demo sign-in
  app/actions.ts    Server Actions
  proxy.ts          route guard
  server/auth.ts    Data Access Layer
  server/services/  transactions, refunds, metrics, flags, audit
  db/               schema, client, seed
  lib/rbac.ts       permission matrix
tests/              Vitest suites on an in-memory Postgres
```

## Run locally

Requires Node 22 and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000 and pick a role. No database or env vars needed: an in-memory Postgres is created and seeded with 640 transactions on first request.

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Deploy

Vercel for the app and Neon for Postgres, both on free tiers.

### 1. Database on Neon

1. Create a project at [neon.tech](https://neon.tech) and copy the **pooled** connection string.
2. In GitHub: **Settings → Secrets and variables → Actions → New repository secret**, name `DATABASE_URL`.
3. **Actions → Database → Run workflow** (leave "seed" checked). This applies `drizzle/*.sql` and loads the demo data. Re-running it is safe.

### 2. App on Vercel

1. At [vercel.com](https://vercel.com): **Add New → Project** and import this repo. Vercel detects Next.js and pnpm.
2. Add environment variables:
   - `AUTH_SECRET`: a random string, e.g. the output of `openssl rand -hex 32`. Required; the app refuses to sign sessions without it.
   - `DATABASE_URL`: the Neon string from step 1.
3. Click **Deploy**. Pushes to `main` redeploy; pull requests get preview URLs.

Without `DATABASE_URL` the deploy still works, but each serverless instance gets its own in-memory database, so changes don't persist. Fine for a quick preview, not for a shared demo.

### 3. CI

`.github/workflows/ci.yml` runs typecheck, lint, tests and the production build on every push and pull request.

## Roadmap

A real identity provider, CSV export, four-eyes approval for large refunds, Playwright E2E per role, date-range filters and user management. Details in [SPEC.md](SPEC.md).

## Author

Joaquín Navarre, Frontend Developer. [GitHub](https://github.com/JoacoNavarre)
