# MANDISETU API Reference (Phase 2)

Base URL: `http://localhost:4000/api/v1`  
Interactive Swagger/OpenAPI UI: `http://localhost:4000/docs`

## Response Envelope

All endpoints return a consistent JSON structure:

- **Success**: `{ "success": true, "data": ..., "meta": { "provenance"?: "...", "disclaimer"?: "...", "timestamp": "..." } }`
- **Error**: `{ "success": false, "error": { "code": "...", "message": "...", "details"?: ..., "requestId": "..." } }`

## Endpoints by Module

| Module                    | Endpoints                                                                                                                                                                                                        | Auth / Role                         |
| :------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------- |
| **Health**                | `GET /health`                                                                                                                                                                                                    | Public                              |
| **Auth**                  | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me`, `POST /auth/password`, `GET /auth/sessions`                                                                    | Public / Bearer JWT                 |
| **Farmers**               | `GET /farmers/me`, `PUT /farmers/me`                                                                                                                                                                             | Authenticated                       |
| **Commodities & Markets** | `GET /commodities?q=&category=&page=&limit=`, `GET /commodities/markets?q=&state=&district=`                                                                                                                     | Public                              |
| **Market Prices**         | `GET /market-prices?commodityId=&marketId=&grade=&state=&district=&page=&limit=`, `POST /market-prices`                                                                                                          | Public / `ADMIN`                    |
| **Price Comparison**      | `GET /price-comparison?commodityId=&grade=&quantity=&assumedDistanceKm=`                                                                                                                                         | Public                              |
| **Transport Costs**       | `POST /transport-costs/estimate`                                                                                                                                                                                 | Public                              |
| **Net Realization**       | `POST /net-realization/calculate`, `GET /net-realization/history`                                                                                                                                                | Public / Authenticated              |
| **Gemini AI**             | `POST /gemini/insights`                                                                                                                                                                                          | Public                              |
| **FPOs**                  | `GET /fpos`, `POST /fpos`, `POST /fpos/:id/join`, `GET /fpos/:id/members`, `GET /fpos/pools`, `POST /fpos/pools`                                                                                                 | Public / `FPO_ADMIN` / `ADMIN`      |
| **Buyers**                | `GET /buyers/verified`, `GET /buyers/pending`, `PUT /buyers/me`, `PATCH /buyers/:id/verify`                                                                                                                      | Public / Authenticated / `ADMIN`    |
| **Orders & Offers**       | `GET/POST /orders/selling-requests`, `DELETE /orders/selling-requests/:id`, `POST /orders/offers`, `POST /orders/offers/:offerId/accept` (supports `Idempotency-Key`), `GET /orders`, `PATCH /orders/:id/status` | Authenticated / `BUYER` / Ownership |
| **Transactions**          | `GET /transactions/order/:orderId`, `POST /transactions/order/:orderId/events`                                                                                                                                   | Authenticated                       |
| **Notifications**         | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`                                                                                                                           | Authenticated                       |
| **i18n**                  | `GET /i18n/locales`                                                                                                                                                                                              | Public                              |
| **Admin**                 | `GET /admin/analytics/overview`, `GET /admin/audit-logs`, `GET /admin/users`                                                                                                                                     | `ADMIN`                             |
