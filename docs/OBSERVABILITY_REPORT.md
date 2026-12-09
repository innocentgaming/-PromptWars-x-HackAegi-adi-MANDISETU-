# MANDISETU V3.0 — Observability & Operational Reliability Report

**Date:** 2026-12-09

- **Health & Readiness Endpoints (`apps/api/src/app.ts`):**
  - `GET /health`: Executes `prisma.$queryRaw\`SELECT 1\``, returns `200` (`healthy`) or `503` (`SERVICE_UNAVAILABLE`).
  - `GET /ready`: Verified in `phase4.coverage.test.ts` (`200`), reports `ready`, `database`, `uptimeSeconds`, `geminiMode` (`live` vs `deterministic-fallback`), and `agmarknetConfigured`.
- **Structured Logging & Correlation:** Pino logger (`apps/api/src/lib/logger.ts`) emits JSON logs with `requestId` correlation and secret/PII redaction.
- **Request Hardening:** `bodyLimit: 1_048_576` (1 MB) configured in `buildApp()`.
- **Graceful Degradation:** Gemini failures fall back deterministically (`gemini.service.ts`); missing `DATA_GOV_API_KEY` returns honest status without fabricating prices (`ingestion.service.ts`).
- **Audit Events:** Sensitive actions (`FPO_CREATED`, `POOL_CONTRIBUTION_RECORDED`, `ORDER_CREATED_FROM_OFFER`, buyer verification) write to `AuditLog`.
