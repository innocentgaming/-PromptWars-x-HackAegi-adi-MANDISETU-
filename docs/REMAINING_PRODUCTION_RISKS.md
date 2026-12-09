# MANDISETU V3.0 — Remaining Production Risks & Blockers

**Date:** 2026-12-09

1. **PostgreSQL Verification (`Code Quality`, `Testing`, `Efficiency`):** `docker` is not installed on the local Windows host, blocking `npx prisma migrate deploy` and PostgreSQL concurrency/query-plan verification.
2. **Lighthouse / Core Web Vitals (`Efficiency`):** `npx lighthouse` has not been executed locally (`LCP`, `CLS`, `INP` unmeasured).
3. **Manual NVDA Screen-Reader Verification (`Accessibility`):** `docs/NVDA_VERIFICATION.md` remains `PENDING MANUAL EXECUTION` by a human Windows NVDA operator.
4. **Transitive Production Advisories (`Security`):** `npm audit --omit=dev` exits `1` with 13 advisories (6 moderate, 7 high) requiring breaking major upgrades (`@google/genai`+`zod@4`, `i18next@27`, `@fastify/swagger-ui@6`, `prisma`).
5. **External Agricultural Data (`Problem Statement Alignment`):** `DATA_GOV_API_KEY` is unset locally and the full 1.41 GB Kaggle dataset has not been ingested end-to-end.
6. **Multi-Instance Caching (`Efficiency`):** `TtlCache` is single-instance in-memory only.
