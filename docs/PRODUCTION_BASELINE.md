# MANDISETU — Production Readiness Baseline (Phase 0)

**Generated:** 2026-12-09  
**Environment:** Windows 11, Node `v24.19.0`, npm `11.17.0`, SQLite (`apps/api/prisma/dev.db`)  
**Scope:** Reproducible repository baseline prior to Phase 1 hardening. No application code was modified during Phase 0.

---

## 1. Quality Gate & Build Baseline

| Check            | Command                | Result | Details                                                                                                |
| ---------------- | ---------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| Formatting       | `npm run format:check` | Passed | `All matched files use Prettier code style!`                                                           |
| Linting          | `npm run lint`         | Passed | `eslint .` — 0 errors                                                                                  |
| Type Checking    | `npm run typecheck`    | Passed | `@mandisetu/shared`, `@mandisetu/api`, `@mandisetu/web`                                                |
| Production Build | `npm run build`        | Passed | `tsc` (`shared`, `api`) + `vite v6.4.6` (`web`, 89 modules, `index` JS `389.66 kB` / `118.53 kB` gzip) |

---

## 2. Automated Test & Coverage Baseline (Reconciled)

| Workspace / Suite   | Command                 | Passed / Total | Coverage (V8)                                                   | Notes                                                                                                                          |
| ------------------- | ----------------------- | -------------: | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `@mandisetu/shared` | `vitest run --coverage` |      **3 / 3** | `29.18%` Stmts, `63.63%` Branch, `57.14%` Funcs, `29.18%` Lines | `netRealization.ts`: `100%` Stmts, `87.5%` Branch, `100%` Funcs, `100%` Lines (`netRealization.test.ts`)                       |
| `@mandisetu/api`    | `vitest run --coverage` |    **26 / 26** | `84.56%` Stmts, `68.49%` Branch, `93.84%` Funcs, `84.56%` Lines | 8 test files; excludes `src/server.ts`, `*.test.ts`, `evaluation.dataset.ts`                                                   |
| `@mandisetu/web`    | `vitest run`            |      **4 / 4** | Not collected                                                   | `App.test.tsx`                                                                                                                 |
| Playwright E2E      | `npm run test:e2e`      |      **6 / 6** | N/A                                                             | Chromium (`Desktop Chrome`) against live `node apps/api/dist/server.js` (`127.0.0.1:4000`) & `vite preview` (`127.0.0.1:4173`) |
| **Total**           | —                       |    **39 / 39** | —                                                               | All automated checks passing                                                                                                   |

### Breakdown of `@mandisetu/api` Test Files (26 tests)

- `forecasting.test.ts`: 2
- `phase5.test.ts`: 3
- `gemini.eval.test.ts`: 5
- `app.test.ts`: 4
- `phase7.security.test.ts`: 5
- `phase2.coverage.test.ts`: 3
- `phase6.marketplace.test.ts`: 1
- `phase2.test.ts`: 3

### Breakdown of Playwright E2E Files (6 tests)

- `e2e/a11y.spec.ts`: 2 (`@axe-core/playwright` accessibility scans)
- `e2e/mandisetu.spec.ts`: 4 (live browser workflows)

### Reconciliation of Prior Report Discrepancies

1. **API Coverage (`82.55%` vs `84.56%`)**: The earlier `82.55%` figure included process-bootstrap `src/server.ts` (`0%`) and predated additional happy-path tests in `phase2.coverage.test.ts` covering forecasting and transactions routes. Excluding `src/server.ts` in `apps/api/vitest.config.ts` yields the reproducible **`84.56%`** statement/line coverage (`68.49%` branch, `93.84%` function). Note: Still below the `90%` target (DEF-02).
2. **Playwright E2E (`4/4` vs `6/6`)**: `4/4` reflected only `e2e/mandisetu.spec.ts`. Adding `e2e/a11y.spec.ts` (2 tests) increased the live browser suite to **`6/6`**.
3. **Total Test Count (`36/36` vs `39/39`)**: Adding 1 rate-limit test in `phase7.security.test.ts` (`25 -> 26` API tests) and 2 tests in `e2e/a11y.spec.ts` (`4 -> 6` E2E tests) increased total automated tests from `36` to **`39/39`**.

---

## 3. Security Audit & Key Dependency Versions

- **`npm audit --omit=dev`**: Exited 1 with **13 vulnerabilities (6 moderate, 7 high)**.
- Affected paths reported:
  - `@fastify/static <=10.1.1` (via `@fastify/swagger-ui`)
  - `deepmerge-ts <8.0.0` & `effect <=3.22.0` (via `prisma` / `@prisma/config`)
  - `glob <=14.0.5` & `minimatch`
  - `i18next <26.3.4`
  - `uuid <11.1.1` (via `gaxios`)
  - `zod <4.6.6` (via `@google/genai`)
- **Installed key package versions** (`npm ls zod i18next @fastify/swagger-ui vitest`):
  - `zod@3.25.76` (pinned via `@google/genai@0.14.1` -> `zod-to-json-schema@3.25.2`)
  - `i18next@24.2.3`
  - `@fastify/swagger-ui@5.2.6`
  - `vitest@3.2.7`

---

## 4. Environment, Data & Verification Limitations

| Area                          | Current Status                            | Details & Gaps                                                                                                                                                               |
| ----------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **PostgreSQL**                | Not verified locally                      | Development uses SQLite (`apps/api/prisma/dev.db`). `docker` is not installed on this Windows host, blocking local PostgreSQL container testing.                             |
| **AGMARKNET / `data.gov.in`** | Not verified live                         | `DATA_GOV_API_KEY` is empty (`""`) in `.env`; live API ingestion requires an official API key.                                                                               |
| **Gemini API**                | Key configured locally; E2E uses fallback | `.env` and `apps/api/.env` have `GEMINI_API_KEY` and `GEMINI_MODEL="gemini-flash-latest"`; `playwright.config.ts` sets `GEMINI_API_KEY: ''` to test deterministic fallback.  |
| **Kaggle Dataset**            | Partial / Pending import                  | `khandelwalmanas/daily-commodity-prices-india` full 1.41 GB download was previously cancelled at ~28 MB; `scripts/import_kaggle_mandi.py` exists for filtered/staged import. |
| **Lighthouse**                | Not measured                              | Prior `npx lighthouse` run was cancelled during package download (`lighthouse@13.7.0`); LCP, CLS, INP, and mobile scores are unmeasured.                                     |
| **Manual NVDA**               | Pending manual execution                  | `docs/NVDA_VERIFICATION.md` is marked `PENDING MANUAL EXECUTION`; requires manual Windows NVDA screen-reader walkthrough.                                                    |

---

## 5. Open Defects Mapped to Subsequent Phases

- **Phase 1 (DEF-01):** Security hardening — inspect and resolve/document production advisories (`npm audit --omit=dev`), verify refresh-token rotation/replay, JWT expiry/revocation, RBAC/IDOR, rate limits, and cookie/CORS controls.
- **Phase 2 (DEF-02):** Testing — raise API statement & branch coverage toward `90%` (`price-comparison`, `notifications`, `admin`, etc.), expand live Playwright E2E journeys across Farmer/FPO/Buyer/Admin roles.
- **Phase 3 (DEF-03):** Accessibility — expand `axe-core` coverage, keyboard/focus tests, multilingual UI checks (English, Hindi, Marathi, Kannada), and preserve honest manual NVDA status.
- **Phase 4 (DEF-05):** Historical Kaggle data — inspect, validate, and import filtered Maharashtra Onion/Wheat/Tomato records with strict `historical/imported` provenance.
- **Phase 5:** Official market-data integration — harden `data.gov.in` / AGMARKNET adapter, provenance, freshness, and failure handling.
- **Phase 6 (DEF-04):** Architecture & DB — refactor `orders.routes.ts` into modular route + service layers (`orders.service.ts`, `offers.routes.ts`, etc.) and verify PostgreSQL migration readiness.
- **Phase 7:** Efficiency — measure Lighthouse, concurrent API P50/P95/P99 latency, bundle size, and caching/Gemini latency.
