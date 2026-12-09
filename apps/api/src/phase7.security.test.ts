import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';

function randomPhone(): string {
  return `9${Math.floor(100000000 + Math.random() * 899999999)}`;
}

describe('MANDISETU Phase 7 Security, IDOR & Performance Audit', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('blocks IDOR on orders and transactions for unrelated users', async () => {
    const adminLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { phone: '9800000000', password: 'Mandisetu@2026' },
    });
    const adminToken = adminLogin.json().data.token as string;

    // Create an attacker user unrelated to any existing order
    const attackerReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Unrelated User',
        phone: randomPhone(),
        password: 'Password123!',
        role: 'FARMER',
      },
    });
    const attackerToken = attackerReg.json().data.token as string;

    const existingOrder = await prisma.order.findFirst();
    if (existingOrder) {
      const txGet = await app.inject({
        method: 'GET',
        url: `/api/v1/transactions/order/${existingOrder.id}`,
        headers: { authorization: `Bearer ${attackerToken}` },
      });
      expect(txGet.statusCode).toBe(403);

      const txPost = await app.inject({
        method: 'POST',
        url: `/api/v1/transactions/order/${existingOrder.id}/events`,
        headers: { authorization: `Bearer ${attackerToken}` },
        payload: { eventType: 'PAYMENT_VERIFIED', description: 'Spoofed' },
      });
      expect(txPost.statusCode).toBe(403);

      const statusPatch = await app.inject({
        method: 'PATCH',
        url: `/api/v1/orders/${existingOrder.id}/status`,
        headers: { authorization: `Bearer ${attackerToken}` },
        payload: { status: 'CANCELLED' },
      });
      expect(statusPatch.statusCode).toBe(403);

      // Scoped GET /orders must not leak other users' orders
      const ordersList = await app.inject({
        method: 'GET',
        url: '/api/v1/orders',
        headers: { authorization: `Bearer ${attackerToken}` },
      });
      expect(ordersList.statusCode).toBe(200);
      expect(ordersList.json().data.items).toHaveLength(0);
    }

    // Admin never leaks passwordHash in /admin/users
    const usersRes = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(usersRes.statusCode).toBe(200);
    const firstUser = usersRes.json().data.items[0];
    expect(firstUser.passwordHash).toBeUndefined();
  });

  it('safely handles SQLi-like query inputs and tampered JWTs', async () => {
    const sqliRes = await app.inject({
      method: 'GET',
      url: `/api/v1/commodities?q=${encodeURIComponent("' OR 1=1 --")}`,
    });
    expect(sqliRes.statusCode).toBe(200);
    expect(sqliRes.json().data.items).toHaveLength(0);

    const badJwtRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.tampered.sig' },
    });
    expect(badJwtRes.statusCode).toBe(401);
  });

  it('meets API latency benchmark (< 250ms) for health and market-prices endpoints', async () => {
    const t0 = performance.now();
    const healthRes = await app.inject({ method: 'GET', url: '/health' });
    const healthMs = performance.now() - t0;
    expect(healthRes.statusCode).toBe(200);
    expect(healthMs).toBeLessThan(250);

    const t1 = performance.now();
    const pricesRes = await app.inject({ method: 'GET', url: '/api/v1/market-prices?limit=20' });
    const pricesMs = performance.now() - t1;
    expect(pricesRes.statusCode).toBe(200);
    expect(pricesMs).toBeLessThan(250);

    // Zero-quantity financial calculation must be rejected with 400 VALIDATION_ERROR
    const zeroQtyRes = await app.inject({
      method: 'POST',
      url: '/api/v1/net-realization/calculate',
      payload: {
        commodityName: 'Onion',
        grade: 'A',
        unit: 'QUINTAL',
        quantity: 0,
        quotedPricePerUnit: 2200,
        distanceKm: 20,
      },
    });
    expect(zeroQtyRes.statusCode).toBe(400);
    expect(zeroQtyRes.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('blocks privilege escalation via registration, expired JWTs, and non-admin access to admin routes', async () => {
    // 1. Self-registration as ADMIN must be rejected (400 VALIDATION_ERROR)
    const adminRegRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Escalation Attempt',
        phone: randomPhone(),
        password: 'Password123!',
        role: 'ADMIN',
      },
    });
    expect(adminRegRes.statusCode).toBe(400);
    expect(adminRegRes.json().error.code).toBe('VALIDATION_ERROR');

    // 2. Expired JWT must be rejected (401 UNAUTHORIZED)
    const expiredJwt = jwt.sign(
      { sub: 'fake-user', jti: 'fake-jti', role: 'FARMER', name: 'Expired', locale: 'en' },
      env.JWT_SECRET,
      { expiresIn: -10 },
    );
    const expiredRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${expiredJwt}` },
    });
    expect(expiredRes.statusCode).toBe(401);

    // 3. Non-admin cannot access admin endpoints
    const buyerReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Regular Buyer',
        phone: randomPhone(),
        password: 'Password123!',
        role: 'BUYER',
      },
    });
    const buyerToken = buyerReg.json().data.token as string;

    for (const url of [
      '/api/v1/admin/users',
      '/api/v1/admin/audit-logs',
      '/api/v1/buyers/pending',
    ]) {
      const r = await app.inject({
        method: 'GET',
        url,
        headers: { authorization: `Bearer ${buyerToken}` },
      });
      expect(r.statusCode).toBe(403);
    }
  });

  it('enforces server-side rate-limit headers and decrements remaining quota', async () => {
    const r1 = await app.inject({ method: 'GET', url: '/health' });
    const r2 = await app.inject({ method: 'GET', url: '/health' });
    expect(r1.statusCode).toBe(200);
    expect(r2.statusCode).toBe(200);
    const limit = Number(r1.headers['x-ratelimit-limit']);
    const rem1 = Number(r1.headers['x-ratelimit-remaining']);
    const rem2 = Number(r2.headers['x-ratelimit-remaining']);
    expect(limit).toBeGreaterThan(0);
    expect(rem2).toBeLessThan(rem1);
  });
});
