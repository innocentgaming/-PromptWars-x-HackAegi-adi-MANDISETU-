# MANDISETU V3.0 — Testing Verification Report

**Date:** 2026-12-09  
**Total Automated Tests:** **44 / 44 passing** (`0` failed, `0` skipped)

| Workspace / Suite     | Command                                                    | Passed / Total | V8 Coverage                                                                        |
| --------------------- | ---------------------------------------------------------- | -------------: | ---------------------------------------------------------------------------------- |
| `@mandisetu/shared`   | `npm run test --workspace=@mandisetu/shared -- --coverage` |      **3 / 3** | `netRealization.ts`: `100%` Stmts/Funcs/Lines, `87.5%` Branch (`29.18%` All files) |
| `@mandisetu/api`      | `npm run test --workspace=@mandisetu/api -- --coverage`    |    **31 / 31** | **`90.28%` Stmts/Lines**, `68.77%` Branch, **`98.46%` Funcs**                      |
| `@mandisetu/web`      | `npm run test --workspace=@mandisetu/web`                  |      **4 / 4** | N/A                                                                                |
| Playwright E2E + a11y | `npm run test:e2e`                                         |      **6 / 6** | Live Chromium against built API (`127.0.0.1:4000`) & Vite (`127.0.0.1:4173`)       |

## Key Module Coverage Highlights (`@mandisetu/api`)

- `orders.service.ts`: `96.12%` | `orders.routes.ts`: `98.41%` | `order-lifecycle.ts`: `100%`
- `auth.routes.ts`: `98.26%` | `auth.service.ts`: `94.24%` | `auth-guard.ts`: `100%`
- `errors.ts`: `91.73%` | `cache.ts`: `100%` | `audit.ts`: `100%` | `idempotency.ts`: `100%`
- `ingestion.service.ts`: `96.19%` | `fpos.routes.ts`: `88.65%` | `admin.routes.ts`: `100%`
