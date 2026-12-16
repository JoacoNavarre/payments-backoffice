# Payments Backoffice: Spec

## Goal

An internal tool for a payments company where support and ops staff review transactions, issue refunds and manage checkout feature flags, with role-based access and a full audit trail. It shows how to build a secure, server-rendered admin with Next.js 16.

## Roles

| Permission | Viewer | Operator | Admin |
|---|:-:|:-:|:-:|
| `transactions:read` | ✓ | ✓ | ✓ |
| `transactions:refund` | | ✓ | ✓ |
| `flags:read` | ✓ | ✓ | ✓ |
| `flags:write` | | | ✓ |
| `audit:read` | | | ✓ |

The matrix lives in `src/lib/rbac.ts`. It is enforced three times:

1. **`proxy.ts`**: anonymous users go to `/login`, forbidden routes go to `/forbidden`. Fast but optimistic.
2. **Pages**: every data component calls `requirePermission()` before querying.
3. **Server Actions**: `assertPermission()` runs before any write, because actions can be called directly.

## Routes and rendering

All routes use Partial Prerendering: the shell (sidebar, headings, skeletons) is static, and anything that reads the session or URL streams in behind `<Suspense>`.

| Route | Content | Data strategy |
|---|---|---|
| `/login` | Demo accounts | Static shell, `next` param streamed |
| `/` | KPIs, daily volume chart, split by method | `"use cache"` + `cacheTag("metrics")`, expired with `updateTag` after a refund |
| `/transactions` | Search, filter, sort, paginate | Server-side query; state in the URL |
| `/transactions/[id]` | Details, refunds, audit trail, refund form | Per request |
| `/flags` | Toggle and roll out flags | Per request; read-only below admin |
| `/audit` | Paginated audit log | Per request; admin only |

## Data model

- `merchants`: id, name, category
- `transactions`: id, merchant, customer email, amount (cents), refunded amount, method, status, masked reference, decline reason, created at
- `refunds`: id, transaction, amount, reason, actor, created at
- `feature_flags`: key, description, enabled, rollout %, updated by/at
- `audit_log`: actor email and role, action, target, before/after (jsonb), created at. Append-only.

## Invariants

- A refund locks the transaction row (`SELECT … FOR UPDATE`), so concurrent refunds can never exceed the original amount. Covered by a test.
- Only `approved` and `partially_refunded` transactions can be refunded. Status becomes `refunded` when the full amount is returned.
- The audit row is written in the same database transaction as the change it records.
- Saving a flag without changes does not create an audit entry.

## Database modes

- `DATABASE_URL` set → Postgres through `postgres-js` (Neon in production). Migrate and seed with the `Database` workflow.
- Not set → embedded PGlite (real Postgres in WASM), migrated and seeded on first request. Used for local dev, tests and zero-config demos.

## Roadmap (next tasks for the agents)

1. **Real identity provider**: Auth.js or Clerk instead of demo accounts; map IdP groups to roles. (architect first)
2. **CSV export** of the filtered transaction list, streamed from a Route Handler, audited. (backend, frontend)
3. **Four-eyes approval** for refunds above a threshold: operator requests, admin approves. (architect first)
4. **Playwright E2E in CI** for each role. (devops)
5. **Date range filter** and per-merchant drill-down on the overview. (frontend)
6. **User management** page for admins to change roles, audited. (architect first)
