# MANDISETU V3.0 — Performance & Scalability Report

**Date:** 2026-12-09  
**Target Server:** `node apps/api/dist/server.js` (`127.0.0.1:4099`, `NODE_ENV=test`, SQLite `dev.db`, endpoints `/api/v1/commodities` + `/health`)

## 1. Concurrent API Load Benchmark (`task-1123`)

| Concurrency | Errors | Error Rate | Throughput (req/s) | P50 (ms) | P95 (ms) | P99 (ms) |
| ----------: | -----: | ---------: | -----------------: | -------: | -------: | -------: |
|     **100** |      0 |    `0.00%` |            `279.3` | `255.28` | `272.06` | `300.36` |
|     **250** |      0 |    `0.00%` |            `642.2` | `262.88` | `339.72` | `340.04` |
|     **500** |      0 |    `0.00%` |            `759.8` | `501.06` | `595.81` | `602.64` |

> **Benchmark Conditions & Limitations:** Executed locally on Windows 11 against SQLite with `NODE_ENV=test` (in production, `@fastify/rate-limit` enforces `120 req/min` per IP). This does not substitute for multi-instance PostgreSQL load testing.

## 2. Frontend Bundle & Caching

- **Vite Production Build (`vite v6.4.6`):** 90 modules; CSS `12.92 kB` (`3.43 kB` gzip); `index` JS `401.15 kB` (`121.60 kB` gzip); route-level lazy chunks (`FarmerDashboardPage` `4.12 kB` gzip, `FpoDashboardPage` `1.61 kB` gzip, `BuyerDashboardPage` `1.60 kB` gzip, `AdminDashboardPage` `1.34 kB` gzip).
- **Lighthouse / Core Web Vitals:** Not executed in this environment (`LCP`, `CLS`, `INP` remain unmeasured).
- **Caching:** `TtlCache` (`100%` test coverage) works for single-instance deployment; multi-instance horizontal scaling requires a shared Redis backend.
