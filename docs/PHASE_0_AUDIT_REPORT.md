# MANDISETU — PHASE 0 COMPLETE REPOSITORY AUDIT REPORT

**Date:** 2026-12-09  
**Workspace:** `d:\ageis hack`  
**Runtime:** Node.js `v24.19.0`, npm `11.17.0`, Windows 11  
**Mode:** Read-only audit (zero application source modifications)

---

## 1. Current Architecture & Workspace Inventory

MANDISETU is an npm-workspaces TypeScript modular monolith:

- **`packages/shared` (`@mandisetu/shared`)**: Domain enums (`USER_ROLES`, `SUPPORTED_LOCALES`, `DATA_PROVENANCE`), Zod request schemas, and deterministic financial engine (`calculateNetRealization`, `convertQuantity`, `convertPricePerUnit`).
- **`apps/api` (`@mandisetu/api`)**: Fastify 5 + Prisma 6 backend across 15 domain modules (`auth`, `farmers`, `commodities`, `market-prices`, `price-comparison`, `transport-costs`, `net-realization`, `gemini`, `fpos`, `buyers`, `orders` split into `selling-requests.routes.ts` / `offers.routes.ts` / `orders.routes.ts` / `order-lifecycle.ts`, `transactions`, `notifications`, `i18n`, `admin`).
- **`apps/web` (`@mandisetu/web`)**: React 19 + Vite 6 + `i18next` (`en`, `hi`, `mr`, `kn`) with `React.lazy` route splitting (`LandingPage`, `AuthPage`, `FarmerDashboardPage`, `FpoDashboardPage`, `BuyerDashboardPage`, `AdminDashboardPage`).
- **Database (`apps/api/prisma/dev.db`, SQLite)**: 16+ normalized Prisma models. Observed row counts: `users: 110`, `commodities: 4`, `markets: 4`, `marketPrices: 11`, `fpos: 8`, `buyers: 21`, `orders: 32`.

---

## 2. Verified Baseline Checks

Executed via `task-641` and concurrent load benchmark:

- **Static Quality**: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run build` — all exited `0`.
- **Tests**: **26 / 26 passing** (`@mandisetu/shared`: 3, `@mandisetu/api`: 19, `@mandisetu/web`: 4 including `axe-core` WCAG scan with `0` violations, `color-contrast` excluded in `jsdom`).
- **V8 Coverage**:
  - `@mandisetu/shared/src/netRealization.ts`: **100% Stmts/Funcs/Lines**, **87.5% Branches**.
  - `@mandisetu/api`: **72.08% Stmts/Lines**, **91.93% Funcs**, **66.09% Branches**.
- **Concurrent Load Benchmark (10 workers × 10 requests = 100 requests)**: `errors: 0` (0.00%), `P50: 41.82 ms`, `P95: 125.55 ms`, `P99: 134.52 ms`.

---

## 3. Security & Dependency Findings (`npm audit --omit=dev`)

13 production advisories (6 moderate, 7 high) were observed:

- `@fastify/static <=10.1.1` (High, via `@fastify/swagger-ui@5.2.6`): Mitigated in production by disabling `swaggerUi` when `NODE_ENV=production`; upgrading requires `@fastify/swagger-ui@6` (breaking).
- `zod <4.6.6` (High, via `@google/genai@0.14.1` → `zod-to-json-schema@3.25.2`): `npm ls` confirms `@google/genai@0.14.1` requires `zod@^3.x`; forcing `zod@4` breaks peer compatibility.
- `deepmerge-ts <8.0.0`, `effect <=3.22.0` (High, via `prisma` → `@prisma/config`): Prisma CLI/config transitive dependencies.
- `i18next <26.3.4` (Moderate, `react-i18next@15.7.4`): Requires `i18next@27` (breaking major bump).
- `uuid <11.1.1` (Moderate, via `gaxios`), `glob <=14.0.5` & `minimatch` (Moderate, CLI transitive).

---

## 4. Data Integration Findings

- **Official AGMARKNET (`data.gov.in`)**: `syncFromDataGovIn()` in `apps/api/src/modules/market-prices/ingestion.service.ts` targets resource `9ef84268-d588-465a-a308-a864a43d0070`; `DATA_GOV_API_KEY` is currently unset in `.env`.
- **Kaggle Historical (`khandelwalmanas/daily-commodity-prices-india`)**: ~1.41 GB / 75M+ records in yearly Parquet/CSV files. `scripts/import_kaggle_mandi.py` supports single-file (`--file-path`), state/commodity filtering (`Maharashtra`, `Onion`/`Wheat`/`Tomato`), data-quality validation, and marks records `AGMARKNET_KAGGLE` (`isVerified: false`, `isOfficial: false`).

---

## 5. Defect-to-File Mapping

| ID         | Category      | Defect / Gap                                                                             | Target File(s)                                                                          |
| ---------- | ------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **DEF-01** | Security      | Transitive `npm audit` advisories; need explicit expired-JWT & rate-limit tests          | `package.json`, `apps/api/src/phase7.security.test.ts`                                  |
| **DEF-02** | Testing       | API coverage `72.08%` (< 90% target); no Playwright live browser E2E suite               | `apps/api/src/*.test.ts`, `playwright.config.ts`, `e2e/`                                |
| **DEF-03** | Accessibility | No live browser `color-contrast` / keyboard E2E check; manual NVDA log pending           | `e2e/a11y.spec.ts`, `docs/QA_SECURITY_REPORT.md`                                        |
| **DEF-04** | Code Quality  | `orders` sub-routes still hold business transactions inline; extract `orders.service.ts` | `apps/api/src/modules/orders/orders.service.ts`, `offers.routes.ts`, `orders.routes.ts` |
| **DEF-05** | Data          | Historical Kaggle Maharashtra subset not yet imported/logged into DB with quality report | `scripts/import_kaggle_mandi.py`, `docs/MARKET_DATA.md`                                 |
| **DEF-06** | Infra / Perf  | PostgreSQL migration not yet run against live Postgres; Lighthouse not yet run           | `apps/api/prisma/schema.prisma`, `docs/DEPLOYMENT.md`                                   |

---

## 6. Prioritized Implementation Plan & Rollback Strategy

1. **Phase 1 — Security Remediation (`DEF-01`)**: Add expired-token & rate-limit tests in `phase7.security.test.ts`; verify safe non-breaking dependency updates. _Rollback_: revert `package.json`/`package-lock.json`.
2. **Phase 2 — Testing Infrastructure (`DEF-02`)**: Add unit/integration tests for `price-comparison.routes.ts`, `notifications.routes.ts`, `farmers.routes.ts`, `admin.routes.ts` to push API coverage toward 90%+, and add Playwright browser E2E tests.
3. **Phase 3 — Accessibility (`DEF-03`)**: Run Playwright + `@axe-core/playwright` (including real `color-contrast` and keyboard-only journeys across `en`/`hi`/`mr`/`kn`).
4. **Phase 4–5 — Historical Kaggle & Official AGMARKNET (`DEF-05`)**: Validate & import a Maharashtra historical subset and test `data.gov.in` timeout/retry/fallback behavior.
5. **Phase 6–8 — Architecture, PostgreSQL, Forecasting, Lighthouse & Final Gates (`DEF-04`, `DEF-06`)**: Extract `orders.service.ts`, add baseline 7-day rolling-average forecasting module, run Lighthouse & PostgreSQL checks, and produce the Phase 9 evaluation.
