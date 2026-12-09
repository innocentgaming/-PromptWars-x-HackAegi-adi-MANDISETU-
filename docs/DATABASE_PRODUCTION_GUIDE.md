# MANDISETU — PostgreSQL & Database Production Guide

**Date:** 2026-12-09

## 1. Dual-Provider Strategy (SQLite Dev / PostgreSQL Production)

- **Local Development & Fast Unit/E2E Tests:** `apps/api/prisma/schema.prisma` (`provider = "sqlite"`, `DATABASE_URL="file:./dev.db"`).
- **Production & CI PostgreSQL Verification:** `apps/api/prisma/schema.postgresql.prisma` (`provider = "postgresql"`), containing identical 27 models, `@@unique` constraints, `@@index` definitions, and foreign keys (verified free of SQLite-only column types).

## 2. Controlled Production Migration Order

Migrations are **not** run inside the `api` container startup `CMD`. Instead:

1. Take a pre-deployment PostgreSQL snapshot (`pg_dump -Fc "$DATABASE_URL" > backup.dump`).
2. Run the one-shot `migrate` job (`docker-compose.prod.yml` `migrate` service, `restart: "no"`):
   ```bash
   npx --workspace=@mandisetu/api prisma db push --schema=prisma/schema.postgresql.prisma
   ```
3. Only after `migrate` exits `0` (`service_completed_successfully`), start `api` (`node apps/api/dist/server.js`, non-root `USER node`) and wait for `GET /ready` (`200`).

## 3. Verification Status

- **Local `prisma validate --schema=prisma/schema.postgresql.prisma`:** Passed (`The schema at prisma\schema.postgresql.prisma is valid`).
- **Automated CI PostgreSQL Verification (`.github/workflows/ci.yml` `postgres-verify`):** Configured with `postgres:16-alpine` service container running `prisma validate`, `prisma generate`, `prisma db push`, `db:seed`, and `@mandisetu/api` tests.
- **Local Live PostgreSQL Container:** Not executed locally because `docker` is not installed on this Windows host.
