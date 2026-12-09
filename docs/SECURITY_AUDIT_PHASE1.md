# MANDISETU — Phase 1 Security & Dependency Remediation Report

## 1. Critical Privilege Escalation Fixed

- **Finding**: `registerSchema` in `packages/shared/src/schemas.ts` previously allowed `USER_ROLES` (including `ADMIN`) on `POST /api/v1/auth/register`.
- **Remediation**: Restricted `registerSchema.role` to `PUBLIC_REGISTER_ROLES = ['FARMER', 'FPO_ADMIN', 'BUYER']`.
- **Verification**: `phase7.security.test.ts` confirms `POST /api/v1/auth/register` with `role: 'ADMIN'` returns `400 VALIDATION_ERROR`.

## 2. Authentication, Session & RBAC Verification

- **Refresh-Token Rotation**: `POST /api/v1/auth/refresh` revokes the previous `UserSession` (`revokedAt`) and rejects replayed refresh tokens (`401`).
- **Expired & Tampered JWTs**: Verified `401` rejection in `phase7.security.test.ts`.
- **IDOR & Admin RBAC**: Verified `403` on cross-farmer requests, unrelated-user `/orders/:id/status` and `/transactions/order/:orderId`, and non-admin `/admin/users`, `/admin/audit-logs`, `/buyers/pending`.

## 3. Dependency Compatibility Assessment (`npm audit --omit=dev`)

- Checked `npm view @google/genai version`: `3.8.0` is available, while installed `@google/genai@0.14.1` pins `zod@^3.x` via `zod-to-json-schema@3.25.2`.
- **Controlled Decision**: Avoided forcing `zod@4` / `i18next@27` / `@fastify/swagger-ui@6` without a dedicated major-upgrade migration. `@fastify/static` exposure is mitigated in production by disabling `swaggerUi` when `NODE_ENV=production`.

## 4. Test & Build Results (`task-692`)

- `npm run format`, `npm run lint`, `npm run typecheck`, `npm run build`: exited `0`.
- `npm test`: **27 / 27 passed** (`@mandisetu/shared`: 3, `@mandisetu/api`: 20, `@mandisetu/web`: 4).
