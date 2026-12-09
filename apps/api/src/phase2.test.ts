import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import { prisma } from './lib/prisma.js';

function randomPhone(): string {
  return `9${Math.floor(100000000 + Math.random() * 899999999)}`;
}

describe('MANDISETU Phase 2 Backend Integration', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('supports registration, duplicate phone 409, login, and session revocation on logout', async () => {
    const phone = randomPhone();

    const regRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Test Farmer',
        phone,
        password: 'Password123!',
        role: 'FARMER',
        preferredLocale: 'hi',
      },
    });
    expect(regRes.statusCode).toBe(201);
    const token = regRes.json().data.token as string;

    const dupRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Duplicate Farmer',
        phone,
        password: 'Password123!',
        role: 'FARMER',
      },
    });
    expect(dupRes.statusCode).toBe(409);

    const meRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(meRes.statusCode).toBe(200);

    // Refresh token rotation: old token & old refreshToken must be revoked after rotation
    const refreshToken = regRes.json().data.refreshToken as string;
    const refreshRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken },
    });
    expect(refreshRes.statusCode).toBe(200);
    const rotatedToken = refreshRes.json().data.token as string;

    const replayRefreshRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken },
    });
    expect(replayRefreshRes.statusCode).toBe(401);

    const logoutRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { authorization: `Bearer ${rotatedToken}` },
    });
    expect(logoutRes.statusCode).toBe(200);

    const revokedRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${rotatedToken}` },
    });
    expect(revokedRes.statusCode).toBe(401);
  });

  it('enforces RBAC (403) and market price data-integrity validation (400)', async () => {
    const farmerPhone = randomPhone();
    const farmerReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'RBAC Farmer',
        phone: farmerPhone,
        password: 'Password123!',
        role: 'FARMER',
      },
    });
    const farmerToken = farmerReg.json().data.token as string;

    const adminOnlyRes = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/analytics/overview',
      headers: { authorization: `Bearer ${farmerToken}` },
    });
    expect(adminOnlyRes.statusCode).toBe(403);

    const adminLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { phone: '9800000000', password: 'Mandisetu@2026' },
    });
    expect(adminLogin.statusCode).toBe(200);
    const adminToken = adminLogin.json().data.token as string;

    const commodity = await prisma.commodity.findFirstOrThrow();
    const market = await prisma.market.findFirstOrThrow();

    const invalidPriceRes = await app.inject({
      method: 'POST',
      url: '/api/v1/market-prices',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        marketId: market.id,
        commodityId: commodity.id,
        grade: 'A',
        unit: 'QUINTAL',
        minPrice: 3000,
        modalPrice: 2500,
        maxPrice: 2800,
        observationDate: new Date().toISOString(),
      },
    });
    expect(invalidPriceRes.statusCode).toBe(400);
    expect(invalidPriceRes.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('handles selling requests, buyer verification, offers, ownership, concurrency, and idempotency', async () => {
    const adminLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { phone: '9800000000', password: 'Mandisetu@2026' },
    });
    const adminToken = adminLogin.json().data.token as string;

    // 1. Register two farmers and a buyer
    const f1Reg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Farmer One',
        phone: randomPhone(),
        password: 'Password123!',
        role: 'FARMER',
      },
    });
    const f1Token = f1Reg.json().data.token as string;

    const f2Reg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Farmer Two',
        phone: randomPhone(),
        password: 'Password123!',
        role: 'FARMER',
      },
    });
    const f2Token = f2Reg.json().data.token as string;

    const buyerReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: { name: 'Buyer Co', phone: randomPhone(), password: 'Password123!', role: 'BUYER' },
    });
    const buyerToken = buyerReg.json().data.token as string;

    // 2. Farmer 1 creates profile & selling request
    await app.inject({
      method: 'PUT',
      url: '/api/v1/farmers/me',
      headers: { authorization: `Bearer ${f1Token}` },
      payload: { district: 'Nashik', state: 'Maharashtra', primaryCrops: 'Onion' },
    });

    const commodity = await prisma.commodity.findFirstOrThrow();
    const srRes = await app.inject({
      method: 'POST',
      url: '/api/v1/orders/selling-requests',
      headers: { authorization: `Bearer ${f1Token}` },
      payload: { commodityId: commodity.id, grade: 'A', quantity: 25, unit: 'QUINTAL' },
    });
    expect(srRes.statusCode).toBe(201);
    const srId = srRes.json().data.id as string;

    // Ownership check: Farmer 2 cannot cancel Farmer 1's selling request
    const hijackRes = await app.inject({
      method: 'DELETE',
      url: `/api/v1/orders/selling-requests/${srId}`,
      headers: { authorization: `Bearer ${f2Token}` },
    });
    expect(hijackRes.statusCode).toBe(403);

    // 3. Buyer creates profile & Admin verifies it
    const buyerProfileRes = await app.inject({
      method: 'PUT',
      url: '/api/v1/buyers/me',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { businessName: 'FreshMart Agro', district: 'Pune', state: 'Maharashtra' },
    });
    const buyerProfileId = buyerProfileRes.json().data.id as string;

    const verifyRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/buyers/${buyerProfileId}/verify`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { decision: 'VERIFIED', notes: 'KYC verified' },
    });
    expect(verifyRes.statusCode).toBe(200);

    // 4. Verified buyer submits two offers (one for concurrency test, one for idempotency test)
    const offer1Res = await app.inject({
      method: 'POST',
      url: '/api/v1/orders/offers',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { sellingRequestId: srId, offeredPricePerUnit: 2400, quantity: 25, unit: 'QUINTAL' },
    });
    expect(offer1Res.statusCode).toBe(201);
    const offer1Id = offer1Res.json().data.id as string;

    // Concurrent acceptance: only 1 should succeed (201), the other must get 409 CONFLICT
    const [c1, c2] = await Promise.all([
      app.inject({
        method: 'POST',
        url: `/api/v1/orders/offers/${offer1Id}/accept`,
        headers: { authorization: `Bearer ${f1Token}` },
      }),
      app.inject({
        method: 'POST',
        url: `/api/v1/orders/offers/${offer1Id}/accept`,
        headers: { authorization: `Bearer ${f1Token}` },
      }),
    ]);
    const statuses = [c1.statusCode, c2.statusCode].sort();
    expect(statuses).toEqual([201, 409]);

    // 5. Idempotency test on a second offer
    const offer2Res = await app.inject({
      method: 'POST',
      url: '/api/v1/orders/offers',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { sellingRequestId: srId, offeredPricePerUnit: 2450, quantity: 25, unit: 'QUINTAL' },
    });
    const offer2Id = offer2Res.json().data.id as string;
    const idemKey = crypto.randomUUID();

    const firstAccept = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/offers/${offer2Id}/accept`,
      headers: { authorization: `Bearer ${f1Token}`, 'idempotency-key': idemKey },
    });
    expect(firstAccept.statusCode).toBe(201);

    const replayAccept = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/offers/${offer2Id}/accept`,
      headers: { authorization: `Bearer ${f1Token}`, 'idempotency-key': idemKey },
    });
    expect(replayAccept.statusCode).toBe(201);
    expect(replayAccept.headers['x-idempotent-replay']).toBe('true');
    expect(replayAccept.json().data.orderNumber).toBe(firstAccept.json().data.orderNumber);
  });
});
