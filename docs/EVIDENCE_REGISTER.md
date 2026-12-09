# MANDISETU — Verification Evidence Register

**Evaluation Date:** 2026-12-09  
**Evidence Scale:** `E0` Claimed | `E1` Code inspected | `E2` Manually demonstrated | `E3` Automated and reproducible | `E4` Independently reproducible

| Evidence ID | Category                  | Command / Artifact Inspected                               | Result                | Level | Notes                                                                     |
| ----------- | ------------------------- | ---------------------------------------------------------- | --------------------- | ----- | ------------------------------------------------------------------------- |
| `EV-01`     | Code Quality              | `npm run format:check`                                     | `EXIT_FORMAT=0`       | `E3`  | All matched files pass Prettier                                           |
| `EV-02`     | Code Quality              | `npm run lint`                                             | `EXIT_LINT=0`         | `E3`  | `eslint .` 0 errors                                                       |
| `EV-03`     | Code Quality              | `npm run typecheck`                                        | `EXIT_TYPECHECK=0`    | `E3`  | `shared`, `api`, `web` strict `tsc --noEmit`                              |
| `EV-04`     | Code Quality / Efficiency | `npm run build`                                            | `EXIT_BUILD=0`        | `E3`  | `vite v6.4.6` 90 modules; `index` JS `121.60 kB` gzip, CSS `3.43 kB` gzip |
| `EV-05`     | Testing / Alignment       | `npm run test --workspace=@mandisetu/shared -- --coverage` | `EXIT_SHARED=0` (3/3) | `E3`  | `netRealization.ts`: `100%` Stmts/Funcs/Lines, `87.5%` Branch             |
| `EV-06`     | Testing / Security        | `npm run test --workspace=@mandisetu/api -- --coverage`    | `EXIT_API=0` (26/26)  | `E3`  | `84.56%` Stmts/Lines, `68.49%` Branch, `93.84%` Funcs                     |
| `EV-07`     | Testing                   | `npm run test --workspace=@mandisetu/web`                  | `EXIT_WEB=0` (4/4)    | `E3`  | `App.test.tsx` (navigation, snapshot, i18n)                               |
| `EV-08`     | Testing / Accessibility   | `npm run test:e2e`                                         | `EXIT_E2E=0` (6/6)    | `E3`  | Chromium `e2e/mandisetu.spec.ts` (4) + `e2e/a11y.spec.ts` (2)             |
| `EV-09`     | Security                  | `npm audit --omit=dev`                                     | `EXIT_AUDIT=1`        | `E3`  | 13 advisories (6 moderate, 7 high)                                        |
| `EV-10`     | Security                  | `Select-String` on `git ls-files`                          | `EXIT_SECRET_SCAN=0`  | `E3`  | 0 leaked Gemini/API keys in tracked files                                 |
| `EV-11`     | Code Quality / DB         | `apps/api/prisma/schema.prisma`                            | Inspected (27 models) | `E1`  | PostgreSQL `migrate deploy` blocked (no Docker)                           |
| `EV-12`     | Accessibility             | `docs/NVDA_VERIFICATION.md`                                | Pending               | `E0`  | Manual NVDA screen-reader session not executed                            |
| `EV-13`     | Efficiency                | Lighthouse / Core Web Vitals                               | Not executed          | `E0`  | LCP, CLS, INP unmeasured                                                  |
| `EV-14`     | Problem Alignment         | `.env` / `scripts/import_kaggle_mandi.py`                  | Partial / Blocked     | `E1`  | `DATA_GOV_API_KEY=""`; Kaggle 1.41 GB dataset not ingested                |
