# MANDISETU — Weighted 100-Point AI Evaluation Scorecard

**Evaluation Date:** 2026-12-09  
**Rubric:** Six independent categories × 100 points = 600 points; overall score rounded to 2 decimal places.

## 1. Master Scorecard

| Category          |  Previous |   Current | Maximum | Evidence Level | Status      |
| ----------------- | --------: | --------: | ------: | -------------- | ----------- |
| Code Quality      |        96 |    **90** |     100 | E3             | Partial     |
| Security          |        92 |    **90** |     100 | E3             | Partial     |
| Efficiency        |        91 |    **77** |     100 | E3             | Partial     |
| Testing           |        94 |    **90** |     100 | E3             | Partial     |
| Accessibility     |        95 |    **89** |     100 | E3             | Partial     |
| Problem Alignment |        97 |    **93** |     100 | E3             | Partial     |
| **Overall**       | **94.17** | **88.17** | **100** | **E3**         | **Partial** |

$$\text{Overall Score} = \frac{90 + 90 + 77 + 90 + 89 + 93}{6} = \frac{529}{6} = \mathbf{88.17 / 100}$$

> **Note on Previous vs Current:** The previous `94.17` score used a lighter rubric without explicit `0/5` penalties for unexecuted Lighthouse/Core Web Vitals, `3/10` for `npm audit --omit=dev` advisories, or `-8` for pending manual NVDA verification. The current `88.17` reflects the stricter 10-dimension weighted rubric.

---

## 2. Subcategory Breakdown

### A. Code Quality — 90 / 100

| Dimension                               | Max | Earned | Level | Evidence & Reason for Deduction                                                                                              |
| --------------------------------------- | --: | -----: | ----- | ---------------------------------------------------------------------------------------------------------------------------- |
| Architecture and modularity             |  15 |     15 | E3    | Modular monolith (`packages/shared`, 16 modules in `apps/api/src/modules/`, `orders.service.ts` extracted).                  |
| Type safety                             |  10 |     10 | E3    | `npm run typecheck` (`EXIT_TYPECHECK=0`), strict TS across all 3 workspaces.                                                 |
| Readability and maintainability         |  10 |      9 | E1    | Clean naming/structure; `-1` for monolithic `FarmerDashboardPage.tsx` (~730 lines).                                          |
| Separation of concerns                  |  10 |     10 | E3    | Deterministic math in `netRealization.ts`, AI prompts/safeguards isolated, `orders.service.ts` extracted.                    |
| Reusability                             |  10 |      9 | E1    | Shared `Graphics`, `StatusBox`, `ProvenanceBadge`, `schemas`; `-1` for repeated dashboard fetch logic.                       |
| Error handling                          |  10 |      9 | E3    | Centralized `errors.ts`, though V8 coverage on `errors.ts` is `51.23%`.                                                      |
| API contracts and validation            |  10 |     10 | E3    | Zod validation on all API inputs + OpenAPI/Swagger schema in non-prod.                                                       |
| Database design                         |  10 |      8 | E1    | 27 normalized Prisma models & 4 migrations; `-2` because PostgreSQL `migrate deploy` is blocked locally (no Docker).         |
| Documentation                           |   5 |      5 | E1    | `README.md`, `ARCHITECTURE.md`, `API.md`, `DATABASE_DESIGN.md`, `PRODUCTION_BASELINE.md`, `UX_AUDIT.md`, `REDESIGN_PLAN.md`. |
| Formatting, linting & build reliability |   5 |      5 | E3    | `EXIT_FORMAT=0`, `EXIT_LINT=0`, `EXIT_BUILD=0`.                                                                              |

### B. Security — 90 / 100

| Dimension                        | Max | Earned | Level | Evidence & Reason for Deduction                                                                                                                                                |
| -------------------------------- | --: | -----: | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Authentication                   |  15 |     14 | E3    | JWT Bearer, `bcryptjs`, refresh-token rotation & replay protection (`phase2.test.ts`, `phase7.security.test.ts`); `-1` for SQLite-backed local session test.                   |
| Authorization and RBAC           |  15 |     15 | E3    | `PUBLIC_REGISTER_ROLES` blocks `ADMIN` self-reg; `403` RBAC & cross-user IDOR tests pass.                                                                                      |
| API/input security               |  10 |     10 | E3    | Zod validation + Prisma parameterized queries + SQLi/prompt-injection checks (`gemini.eval.test.ts`).                                                                          |
| Data protection                  |  10 |      9 | E3    | Password hashing + Pino secret/PII redaction; `-1` for unverified prod DB encryption-at-rest.                                                                                  |
| Dependency security              |  10 |      3 | E3    | `npm audit --omit=dev` (`EXIT_AUDIT=1`): 13 advisories (6 moderate, 7 high) across `@fastify/static`, `deepmerge-ts`, `effect`, `glob`, `i18next`, `minimatch`, `uuid`, `zod`. |
| Secrets management               |  10 |     10 | E3    | `EXIT_SECRET_SCAN=0` on `git ls-files`; `.env` gitignored; Gemini key backend-only.                                                                                            |
| Rate limiting                    |  10 |     10 | E3    | `@fastify/rate-limit` verified in `phase7.security.test.ts`.                                                                                                                   |
| Web security controls            |  10 |      9 | E3    | `@fastify/helmet`, strict `CORS_ORIGIN`, `/docs` disabled in prod; `-1` for no live container header scan.                                                                     |
| Audit logging                    |   5 |      5 | E3    | `audit.ts` (`100%` V8 coverage) & `AuditLog` verified in admin/marketplace tests.                                                                                              |
| Security regression verification |   5 |      5 | E3    | `phase7.security.test.ts` (5/5) + `phase2.test.ts` (3/3) pass.                                                                                                                 |

### C. Efficiency — 77 / 100

| Dimension             | Max | Earned | Level | Evidence & Reason for Deduction                                                                                                    |
| --------------------- | --: | -----: | ----- | ---------------------------------------------------------------------------------------------------------------------------------- |
| API performance       |  15 |     13 | E2    | Prior 100-req concurrent test (`0%` errors, P95 `125.55 ms`); `-2` for no 250/500-concurrency test in this session.                |
| Database performance  |  15 |     11 | E1    | Indexed Prisma models; `-4` for no PostgreSQL `EXPLAIN ANALYZE` or pool benchmark.                                                 |
| Frontend performance  |  15 |     13 | E3    | `React.lazy` route splitting (`index` JS `121.60 kB` gzip, CSS `3.43 kB` gzip, 90 modules); `-2` for unmeasured runtime profiling. |
| Caching               |  10 |      7 | E3    | `TtlCache` (`60.86%` coverage); `-3` for single-instance memory cache without shared Redis proof.                                  |
| Scalability           |  10 |      7 | E1    | Stateless JWT + modular design, limited by SQLite/in-memory cache in local setup.                                                  |
| Network optimization  |  10 |      9 | E3    | Paginated APIs, gzipped Vite chunks, zero external image bloat; `-1` for unverified Nginx prod headers.                            |
| Resource efficiency   |  10 |      9 | E3    | Deterministic math avoids LLM arithmetic calls; inline SVGs.                                                                       |
| Background processing |   5 |      4 | E1    | `import_kaggle_mandi.py` & `ingestion.service.ts` (`78.8%` coverage), no async queue worker.                                       |
| Core Web Vitals       |   5 |      0 | E0    | **Not executed** (`npx lighthouse` not run in this environment).                                                                   |
| Monitoring            |   5 |      4 | E3    | `/health` checks DB `SELECT 1` + Pino structured logs; `-1` for no `/ready` or metrics endpoint.                                   |

### D. Testing — 90 / 100

| Dimension                  | Max | Earned | Level | Evidence & Reason for Deduction                                                                                   |
| -------------------------- | --: | -----: | ----- | ----------------------------------------------------------------------------------------------------------------- |
| Unit tests                 |  15 |     14 | E3    | `netRealization.test.ts` (3/3, `100%` line cov), `forecasting.test.ts` (2/2), `App.test.tsx` (4/4).               |
| Integration tests          |  15 |     14 | E3    | 26/26 `@mandisetu/api` tests pass; `-1` for SQLite instead of PostgreSQL integration run.                         |
| API/contract tests         |  10 |     10 | E3    | `app.test.ts` (4/4), `phase2.coverage.test.ts` (3/3).                                                             |
| E2E tests                  |  15 |     13 | E3    | `npm run test:e2e`: 6/6 live Playwright tests pass; `-2` for fallback Gemini mode & partial multi-role E2E depth. |
| Security regression tests  |  10 |     10 | E3    | `phase7.security.test.ts` (5/5) + `phase2.test.ts` auth/IDOR/replay tests.                                        |
| Coverage and branches      |  10 |      7 | E3    | `@mandisetu/api` V8: `84.56%` Stmts/Lines, `68.49%` Branch (`<90%` target).                                       |
| Edge-case tests            |  10 |      9 | E3    | Financial boundaries, `<3` forecast guard, Gemini injection/fallback evals.                                       |
| Database/concurrency tests |   5 |      3 | E3    | Concurrency test on SQLite (`phase2.test.ts`); PostgreSQL lock tests not executed.                                |
| CI automation              |   5 |      5 | E1    | `.github/workflows/ci.yml` configured.                                                                            |
| Test reliability           |   5 |      5 | E3    | **39 / 39** deterministic passes (`0` skipped, `0` flaky).                                                        |

### E. Accessibility — 89 / 100

| Dimension                         | Max | Earned | Level | Evidence & Reason for Deduction                                                                                                                     |
| --------------------------------- | --: | -----: | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| WCAG 2.2 AA                       |  20 |     20 | E3    | Live Chromium `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`): 0 violations on `/`, `/farmer`, `/auth`, `/fpo`, `/buyer`.      |
| Keyboard navigation               |  15 |     15 | E3    | `e2e/a11y.spec.ts` verifies `Tab` -> `Skip to content`, `Enter` navigation, and `tabIndex={0}` table regions.                                       |
| Screen readers                    |  15 |      7 | E1/E0 | Semantic landmarks/ARIA/SVG labels implemented, **but manual NVDA walkthrough (`docs/NVDA_VERIFICATION.md`) is `PENDING MANUAL EXECUTION`** (`-8`). |
| Contrast                          |  10 |     10 | E3    | Live browser `axe-core` `color-contrast` passed across all 5 routes.                                                                                |
| Forms and validation              |  10 |     10 | E3    | Associated `<label>` controls (`Commodity`, `Select Language`) and `role="alert"` errors.                                                           |
| Mobile accessibility              |  10 |     10 | E3    | `375x812` mobile viewport verified (`scrollWidth <= innerWidth`, 0 axe violations).                                                                 |
| Semantic HTML and ARIA            |   5 |      5 | E3    | `<header>`, `<nav>`, `<main>`, `<footer>`, `role="region"`, `role="img"`.                                                                           |
| Multilingual accessibility        |   5 |      4 | E3    | `EN/HI/MR/KN` switcher verified in E2E; `-1` for untranslated secondary dashboard labels.                                                           |
| Motion accessibility              |   5 |      5 | E1    | `@media (prefers-reduced-motion: reduce)` in `apps/web/src/styles.css`.                                                                             |
| Manual and automated verification |   5 |      3 | E3    | Automated `axe-core` verified (`3/3`), manual NVDA pending (`0/2`).                                                                                 |

### F. Problem Statement Alignment — 93 / 100

| Dimension                    | Max | Earned | Level | Evidence & Reason for Deduction                                                                                                                  |
| ---------------------------- | --: | -----: | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Farmer problem understanding |  10 |     10 | E3    | Addresses mandi comparison, post-cost net realization, trends, FPO pooling, and verified buyers.                                                 |
| Reliable agricultural data   |  15 |      9 | E1    | Provenance & historical/live separation implemented; `-6` because `DATA_GOV_API_KEY=""` and full 1.41 GB Kaggle dataset is not ingested locally. |
| Market intelligence          |  10 |     10 | E3    | Comparison, 7D/30D trend chart, distance map, walk-forward `/forecasts`.                                                                         |
| Net realization              |  10 |     10 | E3    | Deterministic `netRealization.ts` (`100%` line cov) + visual breakdown.                                                                          |
| AI recommendation grounding  |  10 |     10 | E3    | `gemini.service.ts` + `safeguards.ts` + `gemini.eval.test.ts` (5/5) + non-guarantee disclaimer.                                                  |
| FPO workflows                |  10 |     10 | E3    | Pool creation, grade/qty validation, contributions, visual progress bars.                                                                        |
| Verified buyers              |  10 |     10 | E3    | Admin-only verification (`PATCH /buyers/:id/verify`), unverified buyers cannot self-verify.                                                      |
| Order transparency           |  10 |     10 | E3    | `order-lifecycle.ts`, `orders.service.ts`, `OrderTimelineStepper`, `TransactionEvent`.                                                           |
| Farmer usability             |   5 |      5 | E3    | Clean layout, `EN/HI/MR/KN`, skeleton loaders, mobile responsiveness.                                                                            |
| Operational usefulness       |   5 |      4 | E3    | End-to-end seeded workflows functional; `-1` pending live `data.gov.in` & PostgreSQL deployment.                                                 |
| Provenance and trust         |   5 |      5 | E3    | Strict separation of `VERIFIED_MARKET_DATA`, `ESTIMATED_CALCULATION`, `AI_ADVISORY`.                                                             |
