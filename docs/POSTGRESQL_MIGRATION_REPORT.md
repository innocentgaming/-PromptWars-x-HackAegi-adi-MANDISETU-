# MANDISETU — PostgreSQL Migration Architecture Report

**Date:** 2026-12-09

## 1. Versioned Migration Setup

- **SQLite (Local Dev/Test):** `apps/api/prisma/schema.prisma` + `apps/api/prisma/migrations/` (`provider = "sqlite"`).
- **PostgreSQL (Staging/Production):** `apps/api/prisma/postgres/schema.prisma` + `apps/api/prisma/postgres/migrations/20261209000000_init/migration.sql` (`23,057` bytes of PostgreSQL DDL generated via `prisma migrate diff --from-empty --to-schema-datamodel prisma/postgres/schema.prisma --script`) + `migration_lock.toml` (`provider = "postgresql"`).

## 2. Separation of Build, Migration, and Startup

- **Render (`render.yaml`):** `buildCommand` generates the PostgreSQL Prisma Client and compiles TypeScript; `preDeployCommand` executes `npx --workspace=@mandisetu/api prisma migrate deploy --schema=prisma/postgres/schema.prisma` before `startCommand: node apps/api/dist/server.js`.
- **Docker (`Dockerfile.api` & `docker-compose.prod.yml`):** `Dockerfile.api` generates the PostgreSQL client and runs `node apps/api/dist/server.js` as non-root `USER node`; `docker-compose.prod.yml` runs a one-shot `migrate` service (`prisma migrate deploy --schema=prisma/postgres/schema.prisma`) before `api` starts.
- **CI (`.github/workflows/ci.yml`):** `postgres-verify` job spins up `postgres:16-alpine` and runs `prisma validate`, `prisma generate`, `prisma migrate deploy`, `db:seed`, and `@mandisetu/api` tests.

## 3. Verification Status

- **Local `prisma validate --schema=prisma/postgres/schema.prisma`:** Passed (`The schema at prisma\postgres\schema.prisma is valid`).
- **Live PostgreSQL `migrate deploy`:** Not executed locally (Docker unavailable on Windows host); automated in GitHub Actions `postgres-verify`.
