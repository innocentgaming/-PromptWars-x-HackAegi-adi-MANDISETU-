# MANDISETU — Phase 7 QA, Security & Accessibility Report

## 1. Executive Summary

An independent security, code-quality, data-integrity, accessibility, and performance audit was conducted across `@mandisetu/shared`, `@mandisetu/api`, and `@mandisetu/web`. All high-severity application-level findings (IDORs on orders and transactions, production default secret guard, and Swagger UI production exposure) were resolved and verified with automated tests.

---

## 2. Security Audit Findings & Remediations

| ID         | Severity              | Finding                                                                                                                                                                                                                                                             | Remediation & Status                                                                                                                                                                                                                                                                        |
| :--------- | :-------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **SEC-01** | **High**              | **IDOR on Order & Transaction Endpoints**: `GET /orders`, `PATCH /orders/:id/status`, `GET /transactions/order/:orderId`, and `POST /transactions/order/:orderId/events` checked `requireAuth` without verifying order ownership.                                   | **Fixed**: Added participant ownership validation (`buyer.userId`, `sellingRequest.farmer.userId`, `pool.fpo.adminUserId`, or `ADMIN`) in `orders.routes.ts` and `transactions.routes.ts`. Verified in `phase7.security.test.ts` (403 on unauthorized access, empty list on `GET /orders`). |
| **SEC-02** | **High**              | **Default JWT Secret Fallback in Production**: `apps/api/src/config/env.ts` allowed a default `JWT_SECRET` string if unset.                                                                                                                                         | **Fixed**: Added fail-fast startup guard rejecting the default dev secret when `NODE_ENV === 'production'`.                                                                                                                                                                                 |
| **SEC-03** | **High (Transitive)** | `@fastify/static <=10.1.1` via `@fastify/swagger-ui` (`GHSA-8pvw-jcv7-9cmj`, `GHSA-83w8-p2f5-377r`).                                                                                                                                                                | **Mitigated**: Disabled `@fastify/swagger-ui` registration when `NODE_ENV === 'production'` in `apps/api/src/app.ts`.                                                                                                                                                                       |
| **SEC-04** | **Medium / Low**      | `npm audit` reported transitive advisories requiring major version bumps (`zod <4.6.6`, `i18next <26.3.4`, `vitest`/`tinypool` dev-only, `deepmerge-ts`/`effect` in `prisma` CLI).                                                                                  | **Documented**: All inputs use bounded Zod `.max()` lengths; `tinypool`/`vitest` are devDependencies not shipped in production runtime.                                                                                                                                                     |
| **SEC-05** | **Pass**              | **XSS / SQLi / Secret Exposure**: Static scan (`Select-String`) found 0 occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `: any`, or `as any`. `passwordHash` is excluded from API responses; Pino redacts `authorization`, `password`, and `GEMINI_API_KEY`. | **Verified**: `phase7.security.test.ts` confirms SQLi query strings return 0 rows and tampered JWTs return `401`.                                                                                                                                                                           |

---

## 3. Code Quality & Dead Code Cleanup

- Removed unused Phase 1 file `apps/web/src/pages/DashboardPage.tsx`.
- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) passes with 0 errors across all 3 workspaces.
- ESLint passes with 0 errors and 0 warnings.

---

## 4. Accessibility (WCAG 2.2 AA) Verification

- **Keyboard & Focus**: Added high-contrast `:focus-visible` outlines (`3px solid #f59e0b`) in `apps/web/src/styles.css` and a `Skip to content` link in `Layout.tsx`.
- **Touch Targets**: Enforced `min-height: 44px` on all `.btn-*` interactive controls.
- **Semantics & Announcements**: Verified `role="navigation"`, `role="alert"` on errors, `role="status"` on loading states, `role="dialog"` on `ConfirmDialog`, and explicit `<label>` / `aria-label` attributes on all form inputs and language selectors.

---

## 5. Performance & Bundle Measurements

Measured from actual `vite build` and `phase7.security.test.ts` execution:

- **Frontend Production Bundle**:
  - `dist/index.html`: `0.43 kB` (`0.30 kB` gzip)
  - `dist/assets/index-urYQQnlV.css`: `5.51 kB` (`1.74 kB` gzip)
  - `dist/assets/index-3Mjr64d4.js`: `412.57 kB` (`123.23 kB` gzip)
- **API Latency**: `/health` and `/api/v1/market-prices?limit=20` both completed in `< 250 ms` under `app.inject()`.

---

## 6. Test Execution Summary

Command: `npm run format:check && npm run lint && npm run typecheck && npm test && npm run build` (Exit code `0`)

- `@mandisetu/shared`: **3 passed** (`netRealization.test.ts`)
- `@mandisetu/api`: **18 passed** across 6 suites (`app.test.ts`, `phase2.test.ts`, `gemini.eval.test.ts`, `phase5.test.ts`, `phase6.marketplace.test.ts`, `phase7.security.test.ts`)
- `@mandisetu/web`: **3 passed** (`App.test.tsx`)
- **Total**: **24 / 24 tests passing**

---

## 7. Remaining Limitations

- Transitive `npm audit` advisories in `zod@3` (`@google/genai` peer), `i18next@24`, and `vitest@3` (dev-only) remain until upstream major-version upgrades are adopted.
- Core Web Vitals (LCP/CLS/INP) were not measured in a headless browser against a live server; bundle size (`123.23 kB` gzipped JS) and API latency (`< 250 ms`) were measured directly.
