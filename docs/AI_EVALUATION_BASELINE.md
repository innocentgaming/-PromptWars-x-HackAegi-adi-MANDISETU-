# MANDISETU — Independent AI Evaluation Baseline

**Evaluation Date:** 2026-12-09  
**Host Environment:** Windows 11, Node `v24.19.0`, npm `11.17.0`, SQLite (`apps/api/prisma/dev.db`), Docker unavailable  
**Scope:** Freshly executed verification baseline against the current repository state (no application code modified during this evaluation).

---

## 1. Executed Command Summary

| Check                        | Exact Command                                                      | Exit Code | Status                  | Key Output                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------ | --------: | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Formatting                   | `npm run format:check`                                             |       `0` | **Passed**              | `All matched files use Prettier code style!`                                                                                   |
| Linting                      | `npm run lint`                                                     |       `0` | **Passed**              | `eslint .` — 0 errors                                                                                                          |
| Type Checking                | `npm run typecheck`                                                |       `0` | **Passed**              | `shared`, `api`, `web` compiled cleanly                                                                                        |
| Production Build             | `npm run build`                                                    |       `0` | **Passed**              | `vite v6.4.6`: 90 modules, CSS `12.92 kB` (`3.43 kB` gzip), `index` JS `401.15 kB` (`121.60 kB` gzip)                          |
| Shared Tests + Coverage      | `npm run test --workspace=@mandisetu/shared -- --coverage`         |       `0` | **Passed**              | **3 / 3** (`netRealization.test.ts`); `netRealization.ts`: `100%` Stmts/Funcs/Lines, `87.5%` Branch; All files: `29.18%` Stmts |
| API Tests + Coverage         | `npm run test --workspace=@mandisetu/api -- --coverage`            |       `0` | **Passed**              | **26 / 26** across 8 files; All files: **`84.56%`** Stmts/Lines, **`68.49%`** Branch, **`93.84%`** Funcs                       |
| Web Unit Tests               | `npm run test --workspace=@mandisetu/web`                          |       `0` | **Passed**              | **4 / 4** (`App.test.tsx`)                                                                                                     |
| Playwright E2E + a11y        | `npm run test:e2e`                                                 |       `0` | **Passed**              | **6 / 6** (`e2e/a11y.spec.ts`: 2, `e2e/mandisetu.spec.ts`: 4) against live `node apps/api/dist/server.js` + `vite preview`     |
| Production Dependency Audit  | `npm audit --omit=dev`                                             |       `1` | **Failed (Advisories)** | **13 vulnerabilities** (6 moderate, 7 high)                                                                                    |
| Tracked Secret Scan          | `Select-String -Path (git ls-files) -Pattern "AQ\.Ab8RN6\|AIzaSy"` |       `0` | **Passed**              | 0 secret matches in tracked files                                                                                              |
| PostgreSQL Migration         | `npx prisma migrate deploy` (PostgreSQL)                           |         — | **Blocked**             | `docker` is not installed on Windows host                                                                                      |
| Lighthouse / Core Web Vitals | `npx lighthouse`                                                   |         — | **Not executed**        | Not run in this evaluation session                                                                                             |
| Manual NVDA Walkthrough      | `docs/NVDA_VERIFICATION.md`                                        |         — | **Not executed**        | `PENDING MANUAL EXECUTION` (requires human NVDA operator)                                                                      |
| Live `data.gov.in` Sync      | `DATA_GOV_API_KEY=""`                                              |         — | **Blocked**             | API key not configured locally                                                                                                 |
| Full Kaggle 1.41 GB Import   | `scripts/import_kaggle_mandi.py`                                   |         — | **Not executed**        | Full 1.41 GB dataset not downloaded/ingested locally                                                                           |

---

## 2. Reconciliation of Prior Report Numbers

- **Total Tests (`36` -> `39`):** Currently **39 / 39 passing** (`3` shared + `26` API + `4` web + `6` Playwright E2E).
- **API V8 Coverage (`82.55%` -> `84.56%`):** Reproducibly **`84.56%` Stmts/Lines, `68.49%` Branch, `93.84%` Funcs** (with `src/server.ts`, `*.test.ts`, and `evaluation.dataset.ts` excluded in `apps/api/vitest.config.ts`).
- **Prior Score (`94.17 / 100`) vs Strict 100-Point Rubric (`88.17 / 100`):** The prior scorecard used a lighter rubric without explicit `0/5` deductions for unexecuted Core Web Vitals, `3/10` for `npm audit --omit=dev` advisories, or `-8` for pending manual NVDA verification.
