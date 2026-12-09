# MANDISETU — Collective Selling & Marketplace Workflow (Phase 6)

## 1. End-to-End Collective Selling Journey

```text
Farmer A + Farmer B + Farmer C
  └─▶ Join FPO (POST /fpos/:id/join) ──▶ FPO Admin Approves (PATCH /fpos/:id/members/:membershipId/approve)
        └─▶ Contribute Produce (POST /fpos/pools/:poolId/contribute)
              └─▶ Pool reaches targetQuantity ──▶ Status: READY_FOR_BUYER
                    └─▶ Verified Buyers submit Offers (POST /orders/offers)
                          └─▶ Gemini AI Offer Comparison (POST /gemini/compare-offers)
                                └─▶ FPO Admin Accepts Offer (POST /orders/offers/:offerId/accept)
                                      └─▶ Order Lifecycle: CREATED → CONFIRMED → FULFILLMENT → COMPLETED (requires verified payment)
```

## 2. Authorization & Integrity Rules

- **FPO Membership**: Farmers must hold `ACTIVE` membership in the owning FPO before contributing produce to a `CollectivePool`.
- **Buyer Verification**: Unverified buyers (`PENDING` or `REJECTED`) are blocked (`403 FORBIDDEN`) from submitting offers and are never labeled as verified.
- **Order State Machine**: Transitions are validated by `isValidOrderTransition()` in `apps/api/src/modules/orders/order-lifecycle.ts`.
- **Payment Integrity**: Transitioning an order to `COMPLETED` or `SETTLED` is rejected (`400 PAYMENT_VERIFICATION_REQUIRED`) unless a `PAYMENT_VERIFIED` `TransactionEvent` or `paymentVerified: true` + `referenceNo` is recorded.
