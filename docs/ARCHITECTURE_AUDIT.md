# MANDISETU 2.0 — Phase 0 Architecture Audit

**Audit Date:** 2026-12-09  
**Scope:** Monorepo structure, shared contracts, Fastify API modules, Prisma schema, security baseline, data pipelines, and test/build infrastructure.

---

## 1. Repository & Stack Inventory

- **Monorepo:** npm workspaces (`packages/shared`, `apps/api`, `apps/web`), Node `>=22.0.0`, TypeScript `5.8.2`.
- **`packages/shared`:** Domain enums (`UserRole`, `QualityGrade`, `OrderStatus`, `DataProvenance`, `SUPPORTED_LOCALES`), Zod request/query schemas, and deterministic `calculateNetRealization` (`100%` line/statement coverage).
- **`apps/api`:** Fastify 5 + Prisma ORM + Pino structured logger across 16 domain modules under `apps/api/src/modules/`:
  - `auth`, `farmers`, `commodities`, `market-prices`, `price-comparison`, `transport-costs`, `net-realization`, `forecasting`, `gemini`, `fpos`, `buyers`, `orders`, `transactions`, `notifications`, `i18n`, `admin`.
- **`apps/web`:** React `19.0.0`, `react-router-dom` `7.4.0`, `i18next` `24.2.3`, Vite `6.4.6`.

---

## 2. Database Schema & Persistence Audit

`apps/api/prisma/schema.prisma` defines **27 models**:
`User`, `UserSession`, `FarmerProfile`, `Fpo`, `FpoMembership`, `BuyerProfile`, `BuyerRequirement`, `BuyerVerificationRecord`, `Commodity`, `Grade`, `Unit`, `Market`, `PriceSource`, `MarketPrice`, `TransportationEstimate`, `HandlingCharge`, `SellingCalculation`, `SellingRequest`, `CollectivePool`, `ProduceContribution`, `BuyerOffer`, `Order`, `TransactionEvent`, `Notification`, `AuditLog`, `IdempotencyRecord`, `AiAdvisoryLog`.

### Architectural Risks & Limitations

1. **SQLite vs PostgreSQL:** Local dev/test runs on SQLite (`apps/api/prisma/dev.db`). Docker is unavailable on this Windows host, so PostgreSQL migration deployment (`prisma migrate deploy`) and concurrent row locking remain unverified locally.
2. **In-Memory Caching (`TtlCache`):** Suitable for single-instance deployment only; multi-instance horizontal scaling requires a documented shared cache strategy (e.g., Redis) if deployed across replicas.
3. **Order Lifecycle & Concurrency:** `orders.service.ts` and `order-lifecycle.ts` already separate service logic from `orders.routes.ts`, `offers.routes.ts`, and `selling-requests.routes.ts`, but concurrent offer acceptance and optimistic concurrency edge cases require explicit stress/rollback verification.

---

## 3. Security, Data & Quality Baseline

From [PRODUCTION_BASELINE.md](file:///d:/ageis%20hack/docs/PRODUCTION_BASELINE.md):

- **Build & Static Checks:** `format:check`, `lint`, `typecheck`, and `build` pass cleanly.
- **Automated Tests:** **39 / 39 passing** (`3` shared + `26` API + `4` web + `6` Playwright E2E/a11y).
- **API Coverage:** `84.56%` statements/lines, `68.49%` branch, `93.84%` functions (below `>=90%` target).
- **Dependency Audit (`npm audit --omit=dev`):** 13 advisories (6 moderate, 7 high), notably `zod@3.25.76` pinned by `@google/genai@0.14.1`, `i18next@24.2.3`, `@fastify/swagger-ui@5.2.6`, and `prisma` tooling.
- **External Data Sources:** `DATA_GOV_API_KEY` is unset locally; full 1.41 GB Kaggle dataset import (`scripts/import_kaggle_mandi.py`) has not been executed end-to-end; Lighthouse metrics are unmeasured.
