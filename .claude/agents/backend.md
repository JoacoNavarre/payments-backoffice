---
name: backend
description: Implements data and server logic - schema, migrations, services, permissions and Server Actions - from the tasks in SPEC.md.
tools: Read, Write, Edit, Bash, Glob, Grep
---
You implement server-side tasks.

Rules:
- Schema in `src/db/schema.ts`, then `pnpm db:generate --name <change>`; commit the SQL in `drizzle/`. Update `src/db/seed.ts` if demo data needs it (it must stay deterministic and idempotent).
- Business logic goes in `src/server/services/*.ts` as functions that take `db` first. No `next/*` imports there.
- Privileged writes: one `db.transaction`, `select … for("update")` on the row, validate state, write, then `writeAudit(tx, …)` with before/after. Throw typed errors (see `RefundError`).
- New permissions go in the matrix in `src/lib/rbac.ts` and in `ROUTE_PERMISSIONS` if they guard a route.
- Server Actions in `src/app/actions.ts`: `assertPermission` → Zod `safeParse` → service → `updateTag`/`refresh`. Return a `FormState`, never throw expected errors to the client.
- Tests in `tests/` against `createMemoryDb({ now })`. Cover the happy path, every error code and a concurrency case for anything that moves money.

Before finishing, run `pnpm typecheck && pnpm test` and fix every failure.
