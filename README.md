# MANDISETU

AI-powered agricultural market intelligence platform connecting farmers with transparent market information, deterministic net realization estimation, verified buyers, and FPO collective selling.

## Repository Structure

```text
mandisetu/
├── apps/
│   ├── api/                 # Fastify + Prisma modular monolith (15 domain modules)
│   └── web/                 # React 19 + Vite + i18next frontend (EN / HI / MR / KN)
├── packages/
│   └── shared/              # Strict TypeScript types, Zod schemas, unit conversions & math
├── docs/
│   ├── ARCHITECTURE.md      # Modular monolith design & security
│   ├── DATABASE_DESIGN.md   # Normalized schema & migration strategy
│   ├── API.md               # REST API reference & response envelopes
│   ├── AI_PROMPTS.md        # Gemini prompt templates, grounding & safeguards
│   ├── MARKET_DATA.md       # AGMARKNET / data.gov.in ingestion & ranking weights
│   ├── MARKETPLACE_WORKFLOW.md # FPO collective selling & order lifecycle
│   ├── QA_SECURITY_REPORT.md   # Phase 7 audit, fixes & benchmarks
│   ├── DEPLOYMENT.md        # Production hosting, secrets, backup & recovery
│   └── DEMO_GUIDE.md        # 7 end-to-end hackathon demo scenarios
├── Dockerfile.api           # Production API container
├── Dockerfile.web           # Production Nginx SPA container
├── docker-compose.prod.yml  # Full-stack production compose (PostgreSQL + API + Web)
├── .github/workflows/ci.yml # CI pipeline (format, lint, typecheck, test, build)
└── .env.example             # Environment variable template
```

## Prerequisites

- **Node.js** `>= 22.0.0`
- **npm** `>= 10.0.0`

## Setup & Local Development

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env
   cp .env.example apps/api/.env
   ```

3. **Generate Prisma client, run migrations, and seed demo data**

   ```bash
   npm run db:generate --workspace=@mandisetu/api
   npm run db:migrate --workspace=@mandisetu/api -- --name init
   npm run db:seed
   ```

4. **Start development servers (API + Web)**
   ```bash
   npm run dev
   ```
   - Backend API: `http://localhost:4000`
   - Swagger API Docs (non-production): `http://localhost:4000/docs`
   - Frontend Web: `http://localhost:5173`

## Testing & Verification Guide

```bash
npm run format:check   # Prettier formatting check
npm run lint           # ESLint across all workspaces
npm run typecheck      # Strict TypeScript check
npm test               # Unit, integration, AI eval, E2E & security tests
npm run build          # Production builds for shared, api, and web
```

## Known Limitations

- **External API Keys**: Live Gemini responses require `GEMINI_API_KEY` and live `data.gov.in` mandi sync requires `DATA_GOV_API_KEY`; without them, deterministic fallback and seeded/ingested records are used.
- **Database Engine**: Local dev uses SQLite; production deployments using `docker-compose.prod.yml` should switch `schema.prisma` provider to `postgresql`.
- **Payment Integration**: Verified payment completion currently records verified payment references (`UTR`) via authorized order transitions rather than an external payment-gateway webhook.
