import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../app.js';
import { prisma } from '../../lib/prisma.js';

function randomPhone(): string {
  return `9${Math.floor(100000000 + Math.random() * 899999999)}`;
}

describe('MANDISETU Phase 6 Collective Selling & Marketplace Ecosystem', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('executes full Farmer A+B+C -> FPO -> Pool -> Offers -> AI Compare -> Order -> Verified Payment lifecycle', async () => {
    const adminLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { phone: '9800000000', password: 'Mandisetu@2026' },
    });
    const adminToken = adminLogin.json().data.token as string;

    // 1. Register FPO Admin + 3 Farmers
    const fpoReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'FPO Lead',
        phone: randomPhone(),
        password: 'Password123!',
        role: 'FPO_ADMIN',
      },
    });
    const fpoToken = fpoReg.json().data.token as string;

    const farmers: Array<{ token: string; phone: string }> = [];
    for (const label of ['Farmer A', 'Farmer B', 'Farmer C']) {
      const phone = randomPhone();
      const reg = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: { name: label, phone, password: 'Password123!', role: 'FARMER' },
      });
      const token = reg.json().data.token as string;
      await app.inject({
        method: 'PUT',
        url: '/api/v1/farmers/me',
        headers: { authorization: `Bearer ${token}` },
        payload: { district: 'Nashik', state: 'Maharashtra', primaryCrops: 'Onion' },
      });
      farmers.push({ token, phone });
    }

    // 2. Create FPO & Pool
    const fpoRes = await app.inject({
      method: 'POST',
      url: '/api/v1/fpos',
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: {
        name: 'Godavari Collective FPO',
        registrationNumber: `FPO-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        district: 'Nashik',
        state: 'Maharashtra',
      },
    });
    expect(fpoRes.statusCode).toBe(201);
    const fpoId = fpoRes.json().data.id as string;

    const commodity = await prisma.commodity.findFirstOrThrow();
    const poolRes = await app.inject({
      method: 'POST',
      url: '/api/v1/fpos/pools',
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: {
        fpoId,
        commodityId: commodity.id,
        grade: 'A',
        unit: 'QUINTAL',
        targetQuantity: 100,
      },
    });
    expect(poolRes.statusCode).toBe(201);
    const poolId = poolRes.json().data.id as string;

    // 3. Unapproved farmer cannot contribute (403)
    const unapprovedContribute = await app.inject({
      method: 'POST',
      url: `/api/v1/fpos/pools/${poolId}/contribute`,
      headers: { authorization: `Bearer ${farmers[0]!.token}` },
      payload: { quantity: 30, grade: 'A', unit: 'QUINTAL' },
    });
    expect(unapprovedContribute.statusCode).toBe(403);

    // 4. Farmers join & FPO Admin approves memberships
    for (const f of farmers) {
      const joinRes = await app.inject({
        method: 'POST',
        url: `/api/v1/fpos/${fpoId}/join`,
        headers: { authorization: `Bearer ${f.token}` },
      });
      expect(joinRes.statusCode).toBe(201);
      const membershipId = joinRes.json().data.id as string;

      const approveRes = await app.inject({
        method: 'PATCH',
        url: `/api/v1/fpos/${fpoId}/members/${membershipId}/approve`,
        headers: { authorization: `Bearer ${fpoToken}` },
        payload: { status: 'ACTIVE' },
      });
      expect(approveRes.statusCode).toBe(200);
    }

    // 5. Farmer A (30) + Farmer B (40) + Farmer C (35) contribute -> 105 Qtl (READY_FOR_BUYER)
    const quantities = [30, 40, 35];
    let lastPoolStatus = '';
    let lastPoolQty = 0;
    for (let i = 0; i < farmers.length; i++) {
      const cRes = await app.inject({
        method: 'POST',
        url: `/api/v1/fpos/pools/${poolId}/contribute`,
        headers: { authorization: `Bearer ${farmers[i]!.token}` },
        payload: { quantity: quantities[i], grade: 'A', unit: 'QUINTAL' },
      });
      expect(cRes.statusCode).toBe(201);
      lastPoolStatus = cRes.json().data.pool.status;
      lastPoolQty = cRes.json().data.pool.currentQuantity;
    }
    expect(lastPoolQty).toBe(105);
    expect(lastPoolStatus).toBe('READY_FOR_BUYER');

    // 6. Buyer registers, tries unverified offer (403), gets verified, posts requirement & offers
    const buyerReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Bulk Buyer',
        phone: randomPhone(),
        password: 'Password123!',
        role: 'BUYER',
      },
    });
    const buyerToken = buyerReg.json().data.token as string;
    const bpRes = await app.inject({
      method: 'PUT',
      url: '/api/v1/buyers/me',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { businessName: 'Deccan Agro Exports', district: 'Pune', state: 'Maharashtra' },
    });
    const buyerProfileId = bpRes.json().data.id as string;

    const unverifiedOffer = await app.inject({
      method: 'POST',
      url: '/api/v1/orders/offers',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { poolId, offeredPricePerUnit: 2500, quantity: 105, unit: 'QUINTAL' },
    });
    expect(unverifiedOffer.statusCode).toBe(403);

    await app.inject({
      method: 'PATCH',
      url: `/api/v1/buyers/${buyerProfileId}/verify`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { decision: 'VERIFIED' },
    });

    const reqRes = await app.inject({
      method: 'POST',
      url: '/api/v1/buyers/requirements',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        commodityId: commodity.id,
        requiredGrade: 'A',
        minQuantity: 80,
        unit: 'QUINTAL',
        deliveryDistrict: 'Pune',
        deliveryState: 'Maharashtra',
      },
    });
    expect(reqRes.statusCode).toBe(201);

    const offer1Res = await app.inject({
      method: 'POST',
      url: '/api/v1/orders/offers',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        poolId,
        grade: 'A',
        offeredPricePerUnit: 2450,
        quantity: 105,
        unit: 'QUINTAL',
        applicableCosts: 2500,
      },
    });
    const offer1Id = offer1Res.json().data.id as string;

    const offer2Res = await app.inject({
      method: 'POST',
      url: '/api/v1/orders/offers',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        poolId,
        grade: 'A',
        offeredPricePerUnit: 2600,
        quantity: 105,
        unit: 'QUINTAL',
        applicableCosts: 2000,
        deliveryConditions: 'Ex-warehouse Pune',
      },
    });
    const offer2Id = offer2Res.json().data.id as string;

    // 7. Gemini AI offer comparison
    const aiCompare = await app.inject({
      method: 'POST',
      url: '/api/v1/gemini/compare-offers',
      payload: {
        commodityName: commodity.name,
        totalQuantity: 105,
        unit: 'QUINTAL',
        locale: 'en',
        offers: [
          { buyerName: 'Offer 1', offeredPricePerUnit: 2450, quantity: 105, applicableCosts: 2500 },
          {
            buyerName: 'Offer 2',
            offeredPricePerUnit: 2600,
            quantity: 105,
            applicableCosts: 2000,
            deliveryConditions: 'Ex-warehouse Pune',
          },
        ],
      },
    });
    expect(aiCompare.statusCode).toBe(200);
    expect(aiCompare.json().data.rankedOffers[0].buyerName).toBe('Offer 2');

    // 8. FPO Admin rejects Offer 1 & accepts Offer 2
    const rejectRes = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/offers/${offer1Id}/reject`,
      headers: { authorization: `Bearer ${fpoToken}` },
    });
    expect(rejectRes.statusCode).toBe(200);
    expect(rejectRes.json().data.status).toBe('REJECTED');

    const acceptRes = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/offers/${offer2Id}/accept`,
      headers: { authorization: `Bearer ${fpoToken}` },
    });
    expect(acceptRes.statusCode).toBe(201);
    const orderId = acceptRes.json().data.id as string;

    // 9. Order lifecycle & verified payment guard
    const invalidJump = await app.inject({
      method: 'PATCH',
      url: `/api/v1/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: { status: 'DRAFT' },
    });
    expect(invalidJump.statusCode).toBe(400);
    expect(invalidJump.json().error.code).toBe('INVALID_STATE_TRANSITION');

    await app.inject({
      method: 'PATCH',
      url: `/api/v1/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { status: 'CONFIRMED' },
    });

    await app.inject({
      method: 'PATCH',
      url: `/api/v1/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: { status: 'FULFILLMENT' },
    });

    // Cannot complete without verified payment
    const unverifiedComplete = await app.inject({
      method: 'PATCH',
      url: `/api/v1/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: { status: 'COMPLETED' },
    });
    expect(unverifiedComplete.statusCode).toBe(400);
    expect(unverifiedComplete.json().error.code).toBe('PAYMENT_VERIFICATION_REQUIRED');

    // Complete with verified payment reference
    const completeRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: {
        status: 'COMPLETED',
        paymentVerified: true,
        referenceNo: 'UTR-2026-998877',
        actualRealization: 271000,
      },
    });
    expect(completeRes.statusCode).toBe(200);
    expect(completeRes.json().data.status).toBe('COMPLETED');
    expect(completeRes.json().data.actualRealization).toBe(271000);
  });
});
