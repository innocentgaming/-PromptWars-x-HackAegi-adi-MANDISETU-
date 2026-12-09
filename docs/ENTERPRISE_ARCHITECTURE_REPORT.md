# MANDISETU V3.0 — Phase 1: Enterprise Software Architecture Report

**Audit Date:** 2026-12-09  
**Scope:** Read-only architecture audit of `packages/shared`, `apps/api`, and `apps/web` prior to code hardening.

---

## 1. Architecture Verification Summary

| Criterion                        | Status                                     | Verified Evidence                                                                                                                                                                                                            |
| -------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Strict TypeScript                | **Passed**                                 | `npm run typecheck` (`EXIT_TYPECHECK=0`) across `@mandisetu/shared`, `@mandisetu/api`, `@mandisetu/web`.                                                                                                                     |
| Modular Architecture             | **Passed**                                 | npm workspaces modular monolith: `packages/shared`, 16 isolated modules in `apps/api/src/modules/`, lazy-loaded pages in `apps/web/src/pages/`.                                                                              |
| Service & Repository Boundaries  | **Passed**                                 | `orders.service.ts`, `order-lifecycle.ts`, `auth.service.ts`, `forecasting.service.ts`, `ingestion.service.ts`, `ranking.service.ts`, `gemini.service.ts` separate domain logic from Fastify route handlers.                 |
| Typed API Contracts & Validation | **Passed**                                 | Zod schemas in `packages/shared/src/schemas.ts` and module routes; Swagger/OpenAPI generated in non-production.                                                                                                              |
| Centralized Error Handling       | **Partial**                                | `apps/api/src/lib/errors.ts` defines `AppError` subclasses, Zod `400`, and Prisma `P2002`/`P2025`/`P2003` mapping (`51.23%` V8 coverage — Prisma/fallback branches untested).                                                |
| Database Transaction Integrity   | **Passed (SQLite) / Blocked (PostgreSQL)** | `orders.service.ts` wraps offer acceptance + order creation + `TransactionEvent` inside `prisma.$transaction` with atomic `updateMany` (`status: 'PENDING'`) guard. PostgreSQL `migrate deploy` blocked locally (no Docker). |
| Configuration & Secrets          | **Passed**                                 | `apps/api/src/config/env.ts` validates env via Zod and terminates if default `JWT_SECRET` is used in `production`.                                                                                                           |
| Dependency Management            | **Action Needed**                          | `npm audit --omit=dev` exits `1` with 13 advisories (6 moderate, 7 high) across transitive/major paths (`zod`, `i18next`, `@fastify/swagger-ui`, `prisma` tooling).                                                          |

---

## 2. Root Causes & Architectural Findings

1. **Monolithic Frontend Page (`FarmerDashboardPage.tsx`):** Combines market comparison, trend chart, Gemini insight/Q&A, selling requests, offers, orders, and FPO discovery in one ~730-line file (`UX_AUDIT.md`).
2. **Untested Error-Mapper Branches (`errors.ts`):** `P2002`/`P2025`/`P2003` and generic `500` error handler branches are at `51.23%` V8 coverage.
3. **Single-Instance `TtlCache` (`apps/api/src/lib/cache.ts`):** Uses an in-process `Map`, which does not share invalidations across multiple API instances.
4. **Local Database & Dependency Gaps:** SQLite dev DB (`apps/api/prisma/dev.db`) cannot substitute for PostgreSQL `migrate deploy` verification; `npm audit --omit=dev` requires controlled remediation.

---

## 3. Baseline Commands Executed

- `npm run format:check` (`EXIT_FORMAT=0`)
- `npm run lint` (`EXIT_LINT=0`)
- `npm run typecheck` (`EXIT_TYPECHECK=0`)
- `npm run build` (`EXIT_BUILD=0`)
- `npm run test --workspace=@mandisetu/api -- --coverage` (`EXIT_API=0`, 26/26, `84.56%` Stmts/Lines, `68.49%` Branch)

---

## 4. Phase 1 Acceptance Status

- **Read-Only Architecture Audit:** **Complete** (`docs/ENTERPRISE_ARCHITECTURE_REPORT.md`).
- **Remaining Blockers for 100/100 Code Quality:** Resolve `npm audit` dependencies safely, add `errors.ts` branch tests, split `FarmerDashboardPage.tsx`, and verify `prisma migrate deploy` against PostgreSQL.
