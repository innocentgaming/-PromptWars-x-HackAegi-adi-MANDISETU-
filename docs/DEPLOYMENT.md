# MANDISETU — Production Deployment, Backup & Recovery Guide

## 1. Infrastructure Overview

- **Frontend (`@mandisetu/web`)**: Static Vite SPA served via Nginx (`Dockerfile.web`, `nginx.conf`) or any static CDN (Cloudflare Pages / Vercel / Firebase Hosting).
- **Backend (`@mandisetu/api`)**: Node.js 22 Fastify modular monolith (`Dockerfile.api`) deployable to Cloud Run, Render, Railway, or Docker Compose (`docker-compose.prod.yml`).
- **Database**: PostgreSQL 16 (production) / SQLite (local dev). Switch `datasource db` provider in `apps/api/prisma/schema.prisma` to `postgresql` before running `prisma migrate deploy` against PostgreSQL.

## 2. Production Secrets Checklist

1. Set a strong random `JWT_SECRET` (minimum 32 characters). The API **refuses to start** in `NODE_ENV=production` if the default dev secret is detected.
2. Set `CORS_ORIGIN` to the exact production frontend origin(s).
3. Store `GEMINI_API_KEY` and `DATA_GOV_API_KEY` in your secret manager (never in frontend `VITE_*` variables).

## 3. Health Checks & Monitoring

- **Liveness & Readiness**: `GET /health` executes `SELECT 1` against the database; returns `200` when healthy and `503` if database connectivity fails.
- **Structured Logging**: Pino JSON logs redact `req.headers.authorization`, `password`, `passwordHash`, and `GEMINI_API_KEY`.
- **AI & External Feed Resilience**:
  - Gemini timeouts (`12s`), retries (2x), and `GEMINI_API_KEY` absence fall back deterministically.
  - `data.gov.in` sync failures do not affect cached verified `MarketPrice` queries.

## 4. Database Backup & Recovery Strategy

- **Automated Daily Backups**:
  ```bash
  pg_dump "$DATABASE_URL" -Fc -f "mandisetu_$(date +%F).dump"
  ```
- **Point-in-Time / Restore**:
  ```bash
  pg_restore --clean --if-exists -d "$DATABASE_URL" mandisetu_YYYY-MM-DD.dump
  ```
- **Migration Rollback**: Apply forward-fix migrations via `npx --workspace=@mandisetu/api prisma migrate deploy` after restoring pre-migration snapshot.
