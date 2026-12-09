# MANDISETU — Architectural Foundation

## 1. Architecture Pattern: Modular Monolith

MANDISETU is built as a **TypeScript Modular Monolith** inside an npm workspaces monorepo:

- `packages/shared`: Shared strict TypeScript types, domain enums, Zod validation schemas, and deterministic financial math (`calculateNetRealization`).
- `apps/api`: Fastify + Prisma + Pino backend organized into 15 isolated domain modules under `apps/api/src/modules/`.
- `apps/web`: React 19 + Vite + i18next frontend with strict provenance separation (`VERIFIED_MARKET_DATA`, `ESTIMATED_CALCULATION`, `AI_ADVISORY`).

### Why Modular Monolith?

1. **Zero distributed-systems overhead** during early phases while enforcing strict module boundaries (`auth`, `farmers`, `commodities`, `market-prices`, `price-comparison`, `transport-costs`, `net-realization`, `gemini`, `fpos`, `buyers`, `orders`, `transactions`, `notifications`, `i18n`, `admin`).
2. **Shared compile-time contracts** via `@mandisetu/shared` prevent API/UI drift.
3. **Future extraction readiness**: Each module owns its routes and services and communicates through well-defined interfaces, allowing any high-load module (e.g., `market-prices` ingestion or `gemini` advisory) to be extracted later if needed.

## 2. Data Provenance & Non-Guarantee Rule

MANDISETU enforces a strict boundary between verified data and estimates/AI:

- **`VERIFIED_MARKET_DATA`**: Sourced from official market records (`MarketPrice` with `sourceName`, `priceDate`, `isVerified`).
- **`ESTIMATED_CALCULATION`**: Deterministic net realization and transport calculations based on user-supplied or default cost assumptions.
- **`AI_ADVISORY`**: Gemini-generated contextual recommendations (`@google/genai`), always accompanied by a non-guarantee disclaimer and logged in `AiAdvisoryLog`. If `GEMINI_API_KEY` is absent or unavailable, the service falls back to a deterministic summary.

## 3. Security & Cross-Cutting Concerns

- **Authentication**: JWT Bearer tokens (`jsonwebtoken`) with `bcryptjs` password hashing and role-based access control (`FARMER`, `FPO_ADMIN`, `BUYER`, `ADMIN`).
- **Validation**: Every request body and query parameter is validated with Zod schemas; validation errors return structured `400 VALIDATION_ERROR` responses.
- **Logging**: Structured JSON logging via Pino with automatic redaction of authorization headers, password fields, and API keys.
- **API Documentation**: Auto-generated OpenAPI/Swagger UI served at `/docs`.
