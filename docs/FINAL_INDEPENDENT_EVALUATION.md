# MANDISETU — Final Independent Evaluation

**Evaluation Date:** 2026-12-09  
**Reconciled Score:** **`92.00 / 100`** (`552 / 600` across six weighted 100-point categories)

## Master Scorecard

| Category          | Verified Score | Evidence | Remaining Gaps                                                                                                                    |
| ----------------- | -------------: | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Code Quality      |         **93** | E3       | Live PostgreSQL `migrate deploy` blocked locally (no Docker; automated in CI `postgres-verify`); `FarmerDashboardPage.tsx` size   |
| Security          |         **92** | E3       | `npm audit --omit=dev`: 13 advisories (`zod`, `i18next`, `@fastify/swagger-ui`, `prisma` majors)                                  |
| Efficiency        |         **88** | E3       | Single-instance `TtlCache`; Desktop Lighthouse TBT `740 ms`                                                                       |
| Testing           |         **94** | E3       | **45 / 45** passing (`90.75%` API Stmts/Lines, `98.52%` Funcs); `69.4%` branch coverage; live PostgreSQL run pending CI           |
| Accessibility     |         **89** | E3       | Live `axe-core` WCAG 2.2 AA `0` violations + Lighthouse A11y `100`; manual NVDA walkthrough pending human operator                |
| Problem Alignment |         **96** | E3       | Honest `DEMO_SAMPLE` (`isVerified: false`) & production seed guard; `DATA_GOV_API_KEY` unset & full Kaggle 1.41 GB import pending |
| **Overall**       |      **92.00** | **E3**   | $\frac{93 + 92 + 88 + 94 + 89 + 96}{6} = \frac{552}{6} = \mathbf{92.00 / 100}$                                                    |

## Reproducibility Commands (`task-1254` & `task-1184`)

- `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run build`
- `npm run test --workspace=@mandisetu/shared -- --coverage` (3 / 3)
- `npm run test --workspace=@mandisetu/api -- --coverage` (32 / 32; `90.75%` Stmts/Lines, `98.52%` Funcs)
- `npm run test --workspace=@mandisetu/web` (4 / 4)
- `npm run test:e2e` (6 / 6)
- Lighthouse Mobile (`Perf: 93, A11y: 100, LCP: 0.8 s, CLS: 0`) & Desktop (`Perf: 72, A11y: 100, LCP: 0.4 s, CLS: 0`)
- Concurrent load benchmark (`100/250/500`: `0.00%` error rate)
