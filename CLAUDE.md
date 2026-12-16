# Payments Backoffice

Internal tool for a payments company: review transactions, issue refunds, manage feature flags and read the audit log. Single Next.js 16 app (App Router, `cacheComponents` on) with MUI 9, Drizzle and Postgres.

## Commands

```bash
pnpm install
pnpm dev                     # embedded DB, seeded on first request
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm db:generate --name x    # after editing src/db/schema.ts
pnpm db:migrate && pnpm db:seed   # against DATABASE_URL
```

## Layout

- `src/db`: schema, client (Postgres or PGlite), deterministic seed
- `src/lib/rbac.ts`: the permission matrix. Single source of truth.
- `src/server/auth.ts`: Data Access Layer (`getCurrentUser`, `requirePermission`, `assertPermission`)
- `src/server/services`: business logic. Takes a `db`, no Next.js imports, tested against PGlite.
- `src/app/actions.ts`: Server Actions. Thin: check permission → validate → call a service → invalidate cache.
- `src/proxy.ts`: optimistic redirect for anonymous users and forbidden routes

## Workflow

Use `.claude/agents/` in order: `architect` → `backend` → `frontend` → `devops` (if infra changes) → `reviewer`. Commit after each task.

## Rules

- Authorization is checked three times: proxy (route), page (`requirePermission`), Server Action (`assertPermission`). Never rely on hiding a button.
- Every privileged write runs in a DB transaction with a row lock and writes an `audit_log` row in the same transaction.
- Money is integer cents. Use `formatMoney` / `parseMoneyToCents`.
- Never store or show raw card data. Masked references only.
- Next 16: read `AGENTS.md` and `node_modules/next/dist/docs/` before using a Next.js API. Runtime data (cookies, params, searchParams) must be read inside `<Suspense>`.
- MUI 9: styles go in `sx`. Don't pass components (e.g. `component={Link}`) to MUI from a Server Component.
