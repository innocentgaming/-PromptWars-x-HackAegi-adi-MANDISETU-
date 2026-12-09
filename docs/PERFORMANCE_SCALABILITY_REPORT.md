# MANDISETU V3.0 — Performance & Scalability Report

**Date:** 2026-12-09  
**API Target:** `node apps/api/dist/server.js` (`127.0.0.1:4099`, `NODE_ENV=test`, SQLite `dev.db`, endpoints `/api/v1/commodities` + `/health`)  
**Web Target:** `vite preview` (`127.0.0.1:4173`) + production API (`127.0.0.1:4000`)

## 1. Concurrent API Load Benchmark (`task-1123`)

| Concurrency | Errors | Error Rate | Throughput (req/s) | P50 (ms) | P95 (ms) | P99 (ms) |
| ----------: | -----: | ---------: | -----------------: | -------: | -------: | -------: |
|     **100** |      0 |    `0.00%` |            `279.3` | `255.28` | `272.06` | `300.36` |
|     **250** |      0 |    `0.00%` |            `642.2` | `262.88` | `339.72` | `340.04` |
|     **500** |      0 |    `0.00%` |            `759.8` | `501.06` | `595.81` | `602.64` |

> **Benchmark Conditions:** Executed locally on Windows 11 against SQLite with `NODE_ENV=test` (in production, `@fastify/rate-limit` enforces `120 req/min` per IP).

## 2. Lighthouse Core Web Vitals (`task-1184`)

Executed via `npx lighthouse http://127.0.0.1:4173/` using Playwright Chromium (`--headless=new --no-sandbox`):

| Preset      | Performance | Accessibility | Best Practices |    SEO |     FCP |     LCP |      TBT | CLS | Speed Index |
| ----------- | ----------: | ------------: | -------------: | -----: | ------: | ------: | -------: | --: | ----------: |
| **Mobile**  |      **93** |       **100** |         **96** | **82** | `0.8 s` | `0.8 s` | `310 ms` | `0` |     `1.9 s` |
| **Desktop** |      **72** |       **100** |         **96** | **82** | `0.4 s` | `0.4 s` | `740 ms` | `0` |     `1.4 s` |

_(Note: Added `<meta name="description">` in `apps/web/index.html` after this run to address the SEO `82` finding.)_

## 3. Frontend Bundle & Caching

- **Vite Production Build (`vite v6.4.6`):** 90 modules; CSS `12.92 kB` (`3.43 kB` gzip); `index` JS `401.15 kB` (`121.60 kB` gzip); route-level lazy chunks (`FarmerDashboardPage` `4.12 kB` gzip, `FpoDashboardPage` `1.61 kB` gzip, `BuyerDashboardPage` `1.60 kB` gzip, `AdminDashboardPage` `1.34 kB` gzip).
- **Caching:** `TtlCache` (`100%` test coverage) works for single-instance deployment; multi-instance horizontal scaling requires a shared Redis backend.
