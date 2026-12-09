# MANDISETU — AI-Powered Agricultural Market Intelligence & Collective Selling Platform

> **Connecting farmers, Farmer Producer Organizations (FPOs), and verified agricultural buyers through transparent mandi price intelligence, deterministic net-realization math, and grounded Gemini AI guidance.**

---

## 1. Problem Statement & Core Mission

Farmers frequently sell produce without timely visibility into mandi-to-mandi price spreads, transport/handling deductions, or collective bulk-selling opportunities. MANDISETU is engineered to help farmers and FPOs answer five practical questions:

1. **Where can I sell at a better price?** — Compare commodity prices across mandis with explicit commodity, variety, grade, unit, observation date, and source attribution.
2. **Which mandi yields the best net realization?** — Compute deterministic post-cost returns (`Gross Revenue - Transport - Handling - Other Costs`) rather than relying on headline modal prices alone.
3. **Should I sell now or monitor the market?** — Inspect historical trends, volatility, and grounded Gemini explanations that never fabricate prices or guarantee profits.
4. **Can I pool produce with other farmers through an FPO?** — Aggregate compatible farmer contributions into bulk lots with strict grade and ownership validation.
5. **Which verified buyers can purchase our collective lot?** — Connect FPOs and farmers with admin-verified buyers through structured offers, orders, and auditable transaction tracking.

---

## 2. System Architecture (Modular Monolith)

MANDISETU is built as a **strict TypeScript Modular Monolith** using npm workspaces (`packages/shared`, `apps/api`, `apps/web`). This avoids premature microservice overhead while enforcing clean module boundaries, shared compile-time contracts, and single-source-of-truth financial calculations.

### High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Frontend (apps/web — React 19 + Vite + i18next)"]
        UI["Role Dashboards (Farmer, FPO, Buyer, Admin)"]
        I18N["Multilingual UI (EN, HI, MR, KN)"]
        A11Y["Accessible Components & Provenance Badges"]
    end

    subgraph Shared["Shared Contracts & Math (packages/shared)"]
        SCHEMAS["Zod Schemas & Domain Enums"]
        MATH["Deterministic Net Realization Engine"]
    end

    subgraph API["Backend Modular Monolith (apps/api — Fastify + Prisma)"]
        GW["Security Layer (Helmet, CORS, Rate Limit, JWT RBAC)"]
        MKT["Market Intelligence (commodities, market-prices, price-comparison, forecasting)"]
        FIN["Cost & Math (transport-costs, net-realization)"]
        MP["Marketplace (farmers, fpos, buyers, orders, offers, transactions)"]
        AI["AI Engine (gemini.service, prompts, safeguards)"]
        OPS["Platform (auth, admin, notifications, i18n, audit)"]
    end

    subgraph Data["Data & External Integrations"]
        DB["Relational DB via Prisma (SQLite dev / PostgreSQL prod)"]
        CACHE["TtlCache (API & AI response caching)"]
        GEMINI["Google Gemini API (@google/genai)"]
        AGMARKNET["Official Mandi API (data.gov.in / AGMARKNET)"]
        KAGGLE["Historical Dataset Importer (scripts/import_kaggle_mandi.py)"]
    end

    UI --> GW
    UI -.-> SCHEMAS
    UI -.-> MATH
    GW --> MKT & FIN & MP & AI & OPS
    MKT & FIN & MP & AI & OPS --> DB
    MKT --> CACHE
    MKT --> AGMARKNET
    KAGGLE --> DB
    AI --> GEMINI
    AI -.-> MATH
    MKT & FIN -.-> SCHEMAS
```

### Why Modular Monolith?

- **Single authoritative financial engine:** `calculateNetRealization` in `packages/shared/src/netRealization.ts` is shared across backend routes and frontend calculators, eliminating calculation drift.
- **Strict domain isolation:** `apps/api/src/modules/` separates 16 domain modules, with order lifecycle state machines (`order-lifecycle.ts`, `orders.service.ts`) decoupled from HTTP route parsing (`orders.routes.ts`, `offers.routes.ts`, `selling-requests.routes.ts`).
- **Clear extraction seam:** High-throughput ingestion (`market-prices/ingestion.service.ts`) or AI advisory (`gemini/gemini.service.ts`) can be extracted into independent workers without rewriting domain contracts.

---

## 3. Data Provenance & AI Safeguard Architecture

MANDISETU enforces a strict separation between verified observations, deterministic calculations, and AI-generated commentary:

| Badge / Classification  | Source                                                                                   | Rules & Guarantees                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `VERIFIED_MARKET_DATA`  | Official mandi observations (`MarketPrice` with `sourceName`, `priceDate`, `isVerified`) | Never fabricated; always carries market, commodity, grade, unit, date, and sync timestamp.               |
| `HISTORICAL_IMPORTED`   | Staged Kaggle dataset (`AGMARKNET_KAGGLE`, `isVerified: false`)                          | Strictly separated from live mandi observations; used for historical trend analysis only.                |
| `ESTIMATED_CALCULATION` | Deterministic backend/shared calculator (`netRealization.ts`)                            | Computes `Gross - (Transport + Handling + Other Costs)` with unit checks; never delegated to an LLM.     |
| `AI_ADVISORY`           | Gemini (`gemini.service.ts`) + deterministic fallback                                    | Explains verified data & net realization in simple EN/HI/MR; never guarantees profits or invents prices. |

### AI Grounding Flow

```mermaid
sequenceDiagram
    participant Farmer as Farmer / FPO UI
    participant API as Fastify API (/api/v1/gemini)
    participant DB as Prisma DB (Verified Prices)
    participant Calc as Deterministic Math (@mandisetu/shared)
    participant Gemini as Google Gemini API

    Farmer->>API: Request market insight or Q&A (commodity, qty, locale)
    API->>DB: Fetch verified MarketPrice & Market records
    API->>Calc: Compute Net Realization & ranking deterministically
    API->>API: Apply prompt-injection & input validation (safeguards.ts)
    alt GEMINI_API_KEY configured & healthy
        API->>Gemini: Send grounded context + structured JSON schema prompt
        Gemini-->>API: Structured advisory + uncertainty notes
    else Key absent / timeout / rate-limit / malformed output
        API->>API: Generate deterministic fallback summary
    end
    API->>DB: Persist usage & audit record (AiAdvisoryLog)
    API-->>Farmer: Return AI_ADVISORY + non-guarantee disclaimer
```

---

## 4. Marketplace & Order Lifecycle Architecture

Farmers can sell individually or pool compatible produce through an FPO before negotiating with admin-verified buyers.

```mermaid
flowchart LR
    F["Farmers (A, B, C)"] -->|"Join & Contribute Produce"| FPO["FPO Pool (Grade & Qty Validated)"]
    FPO -->|"Create Collective Selling Request"| SR["Selling Request"]
    B["Verified Buyer (Admin-Approved)"] -->|"Submit Price & Terms"| OFF["Buyer Offer"]
    SR --> OFF
    OFF -->|"Accept Offer (Transactional)"| ORD["Order Lifecycle"]
    ORD -->|"Track Status & Actual Realization"| TXN["Transaction & Audit Log"]
```

### Controlled Order State Machine

State transitions are validated centrally in `apps/api/src/modules/orders/order-lifecycle.ts` and executed inside Prisma transactions in `apps/api/src/modules/orders/orders.service.ts`:

- **Primary Flow:** `DRAFT` → `SUBMITTED` → `BUYER_REVIEW` → `OFFER_RECEIVED` → `ACCEPTED` → `CONFIRMED` → `FULFILLMENT` → `COMPLETED`
- **Exception States:** `REJECTED`, `CANCELLED`, `DISPUTED` (guarded by role ownership and legal transition rules)

---

## 5. Backend Module & API Map

All API routes are mounted under `/api/v1` (configured in `apps/api/src/app.ts`), alongside `GET /health` (database connectivity check) and `GET /docs` (OpenAPI/Swagger UI, enabled when `NODE_ENV !== 'production'`).

| Module             | Prefix                     | Responsibility                                                          |
| ------------------ | -------------------------- | ----------------------------------------------------------------------- |
| `auth`             | `/api/v1/auth`             | Registration, login, JWT issuance, password hashing (`bcryptjs`)        |
| `farmers`          | `/api/v1/farmers`          | Farmer profiles, farm location, preferred commodities                   |
| `commodities`      | `/api/v1/commodities`      | Commodity & agricultural market discovery                               |
| `market-prices`    | `/api/v1/market-prices`    | Price retrieval, source provenance, AGMARKNET / `data.gov.in` ingestion |
| `price-comparison` | `/api/v1/price-comparison` | Cross-mandi comparison & multi-factor opportunity ranking               |
| `transport-costs`  | `/api/v1/transport-costs`  | Distance, transport, and handling cost estimation                       |
| `net-realization`  | `/api/v1/net-realization`  | Deterministic gross, cost, and net-per-unit calculations                |
| `forecasting`      | `/api/v1/forecasts`        | Historical price trends & volatility analytics                          |
| `gemini`           | `/api/v1/gemini`           | Contextual market insights, offer comparison, farmer Q&A, fallback      |
| `fpos`             | `/api/v1/fpos`             | FPO registration, memberships, produce aggregation                      |
| `buyers`           | `/api/v1/buyers`           | Buyer profiles, commodity requirements, verification status             |
| `orders`           | `/api/v1/orders`           | Selling requests, buyer offers, order creation & lifecycle transitions  |
| `transactions`     | `/api/v1/transactions`     | Order timelines, realization tracking, transaction history              |
| `notifications`    | `/api/v1/notifications`    | In-app notifications and read/unread state                              |
| `i18n`             | `/api/v1/i18n`             | Localized metadata & language support                                   |
| `admin`            | `/api/v1/admin`            | Buyer verification approval, market source monitoring, audit logs       |

---

## 6. Security & Reliability Controls

- **Authentication & RBAC:** JWT Bearer tokens with role enforcement across `FARMER`, `FPO_ADMIN`, `BUYER`, and `ADMIN`; resource-ownership checks prevent cross-farmer and cross-FPO IDOR access.
- **HTTP Hardening:** `@fastify/helmet`, strict `CORS_ORIGIN` allowlist, and `@fastify/rate-limit` (`120 req/min` default, `1000 req/min` in `test`).
- **Validation & Error Handling:** Centralized Zod validation (`400 VALIDATION_ERROR`) and typed error handler (`apps/api/src/lib/errors.ts`).
- **Secret-Safe Logging:** Pino structured logger (`apps/api/src/lib/logger.ts`) redacts authorization headers, passwords, and API keys; Gemini keys never leave the backend.
- **Idempotency & Auditability:** Idempotency helper (`apps/api/src/lib/idempotency.ts`) and audit logging (`apps/api/src/lib/audit.ts`) for sensitive marketplace and admin actions.

---

## 7. Repository Structure

```text
mandisetu/
├── apps/
│   ├── api/                        # Fastify + Prisma backend
│   │   ├── prisma/                 # Schema, SQL migrations, seed script
│   │   └── src/
│   │       ├── config/             # Environment validation
│   │       ├── lib/                # Prisma, logger, errors, cache, audit, auth-guard
│   │       └── modules/            # 16 domain modules + tests
│   └── web/                        # React 19 + Vite + i18next frontend
│       └── src/
│           ├── components/         # Layout, ConfirmDialog, ProvenanceBadge, StatusBox
│           ├── context/            # AuthContext
│           ├── i18n/               # EN, HI, MR, KN translations
│           └── pages/              # Landing, Auth, Farmer, FPO, Buyer, Admin dashboards
├── packages/
│   └── shared/                     # Shared enums, Zod schemas, netRealization engine
├── e2e/                            # Playwright E2E + @axe-core/playwright accessibility tests
├── scripts/
│   └── import_kaggle_mandi.py      # Staged Kaggle historical mandi price importer
├── docs/                           # Architecture, API, Security, Evaluation & Baseline docs
├── .github/workflows/ci.yml        # GitHub Actions CI pipeline
├── Dockerfile.api                  # Backend container definition
├── Dockerfile.web                  # Frontend Nginx container definition
├── docker-compose.prod.yml         # Production compose stack
└── playwright.config.ts            # Live-server E2E test configuration
```

---

## 8. Getting Started (Local Development)

### Prerequisites

- **Node.js** `>= 22.0.0`
- **npm** `>= 10.0.0`
- **Python 3.10+** (optional, only for `scripts/import_kaggle_mandi.py`)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` (and `apps/api/.env` if running Prisma CLI directly inside `apps/api`):

```bash
cp .env.example .env
```

Key variables in `.env.example`:

- `DATABASE_URL="file:./dev.db"` (SQLite for local dev; PostgreSQL URL for staging/production)
- `JWT_SECRET` (minimum 32 characters in production)
- `GEMINI_API_KEY` (optional — leave empty to use deterministic fallback mode)
- `DATA_GOV_API_KEY` (optional — official `data.gov.in` key for live AGMARKNET sync)

### 3. Initialize Database & Seed Data

```bash
npm run db:migrate
npm run db:seed
```

### 4. Start Development Servers

```bash
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000`
- **Swagger Docs (non-production):** `http://localhost:4000/docs`

---

## 9. Scripts, Testing & Quality Gates

All workspace scripts are defined in root `package.json`:

| Command                | Purpose                                                                        |
| ---------------------- | ------------------------------------------------------------------------------ |
| `npm run format:check` | Verify Prettier formatting across `.ts`, `.tsx`, `.js`, `.json`, `.md`, `.yml` |
| `npm run lint`         | Run ESLint across the monorepo                                                 |
| `npm run typecheck`    | Build `@mandisetu/shared` and type-check `shared`, `api`, and `web`            |
| `npm run build`        | Production build for `shared`, `api`, and `web` (`vite build`)                 |
| `npm test`             | Run Vitest suites across `shared`, `api`, and `web`                            |
| `npm run test:e2e`     | Run Playwright E2E + axe-core accessibility tests against built servers        |
| `npm run db:migrate`   | Run Prisma migrations (`@mandisetu/api`)                                       |
| `npm run db:seed`      | Seed demo agricultural data (`@mandisetu/api`)                                 |

### Coverage & E2E Execution

```bash
npm run test --workspace=@mandisetu/api -- --coverage
npm run build
npm run test:e2e
```

---

## 10. Production Deployment (Docker)

Production container definitions are provided in `Dockerfile.api`, `Dockerfile.web`, `nginx.conf`, and `docker-compose.prod.yml`:

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

> **Note:** Ensure `DATABASE_URL` points to a production PostgreSQL instance, `JWT_SECRET` is a strong secret, `NODE_ENV=production` is set (which disables `/docs` Swagger UI), and `CORS_ORIGIN` matches your deployed frontend origin.

---

## 11. Documentation Index

- [Architecture Overview](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [Market Data & Provenance](docs/MARKET_DATA.md)
- [AI Prompts & Safeguards](docs/AI_PROMPTS.md)
- [Marketplace Workflow](docs/MARKETPLACE_WORKFLOW.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Demo Guide](docs/DEMO_GUIDE.md)
- [QA & Security Report](docs/QA_SECURITY_REPORT.md)
- [Production Baseline (Phase 0)](docs/PRODUCTION_BASELINE.md)
- [Manual NVDA Checklist](docs/NVDA_VERIFICATION.md)

---

## 12. Current Verified Baseline & Known Limitations

As recorded in [PRODUCTION_BASELINE.md](docs/PRODUCTION_BASELINE.md):

- **Verified passing locally:** `format:check`, `lint`, `typecheck`, `build`, and `39/39` automated tests (`3` shared + `26` API + `4` web + `6` Playwright E2E/a11y).
- **Open items tracked for hardening:**
  - `npm audit --omit=dev` currently reports transitive advisories (notably `zod@3.25.76` pinned via `@google/genai@0.14.1`, `i18next@24.2.3`, `@fastify/swagger-ui@5.2.6`, and `prisma` tooling).
  - API V8 coverage is `84.56%` statements/lines (`68.49%` branch) vs the `90%` target.
  - PostgreSQL migration/runtime has not yet been executed locally (no Docker daemon on the local Windows host).
  - Live `data.gov.in` sync requires a `DATA_GOV_API_KEY`; full Kaggle historical import (`scripts/import_kaggle_mandi.py`), Lighthouse audits, and manual NVDA verification (`docs/NVDA_VERIFICATION.md`) are pending execution.
