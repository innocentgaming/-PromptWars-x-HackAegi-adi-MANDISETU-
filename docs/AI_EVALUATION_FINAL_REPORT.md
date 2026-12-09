# MANDISETU — Independent AI Evaluation Final Report

**Evaluation Date:** 2026-12-09  
**Overall Score:** **`88.17 / 100`** (`529 / 600` across six weighted 100-point categories)  
**Target:** `100 / 100` (not claimed; exact deductions documented below)

---

## 1. Executive Summary

MANDISETU demonstrates strong engineering fundamentals: strict TypeScript compilation, zero-error linting/formatting, **39 / 39** passing automated tests (`3` shared + `26` API + `4` web + `6` live Playwright E2E/a11y), deterministic financial math (`100%` line coverage on `netRealization.ts`), verified RBAC/IDOR/JWT-replay defenses, zero `axe-core` WCAG 2.2 AA violations on tested routes, and strict separation of verified market data, historical Kaggle data, deterministic estimates, and non-guaranteed Gemini advisories.

Under the stricter 10-dimension weighted rubric, the overall score is **`88.17 / 100`** (compared to `94.17 / 100` under the prior lighter rubric) because unexecuted or blocked production verifications — **Lighthouse/Core Web Vitals**, **PostgreSQL `migrate deploy`**, **manual NVDA screen-reader testing**, **`npm audit --omit=dev` (13 advisories)**, **API coverage (`84.56%` vs `90%`)**, and **live `data.gov.in` / full Kaggle 1.41 GB ingestion** — are strictly penalized rather than assumed.

---

## 2. Category Scores & Arithmetic

| Category          |     Score |     Max | Key Deductions                                                                                                                                                                                                                                                                                    |
| ----------------- | --------: | ------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code Quality      |    **90** |     100 | PostgreSQL `migrate deploy` blocked (`-2`), `errors.ts` `51.23%` cov (`-1`), `FarmerDashboardPage.tsx` size (`-1`), minor UI fetch duplication (`-1`)                                                                                                                                             |
| Security          |    **90** |     100 | `npm audit --omit=dev` 13 advisories (`-7`), SQLite session test (`-1`), unverified prod DB encryption (`-1`), no live container header scan (`-1`)                                                                                                                                               |
| Efficiency        |    **77** |     100 | Core Web Vitals / Lighthouse not run (`-5`), PostgreSQL query plans not run (`-4`), single-instance `TtlCache` (`-3` cache, `-3` scalability), no 250/500-req load test (`-2`), runtime profiling (`-2`), `/ready` & worker queue (`-2`), Nginx prod headers (`-1`), `Resource efficiency` (`-1`) |
| Testing           |    **90** |     100 | API coverage `84.56%` stmts / `68.49%` branch vs `90%` (`-3`), PostgreSQL concurrency/integration (`-3`), E2E fallback Gemini & multi-role depth (`-2`), unit/edge gaps (`-2`)                                                                                                                    |
| Accessibility     |    **89** |     100 | Manual NVDA pending (`-8` screen readers, `-2` manual verification), partial `HI/MR/KN` secondary dashboard strings (`-1`)                                                                                                                                                                        |
| Problem Alignment |    **93** |     100 | `DATA_GOV_API_KEY=""` & full Kaggle 1.41 GB dataset not ingested locally (`-6`), live operational deployment pending (`-1`)                                                                                                                                                                       |
| **Overall**       | **88.17** | **100** | $(90 + 90 + 77 + 90 + 89 + 93) / 6 = 529 / 6 = \mathbf{88.17}$                                                                                                                                                                                                                                    |

---

## 3. Reproducibility Commands

```bash
npm run format:check
npm run lint
npm run typecheck
npm run build
npm run test --workspace=@mandisetu/shared -- --coverage
npm run test --workspace=@mandisetu/api -- --coverage
npm run test --workspace=@mandisetu/web
npm run test:e2e
npm audit --omit=dev
```

Full per-item evidence is recorded in [EVIDENCE_REGISTER.md](file:///d:/ageis%20hack/docs/EVIDENCE_REGISTER.md), critical failure gate checks in [CRITICAL_FAILURES.md](file:///d:/ageis%20hack/docs/CRITICAL_FAILURES.md), and prioritized next steps in [REMAINING_REMEDIATION.md](file:///d:/ageis%20hack/docs/REMAINING_REMEDIATION.md).
