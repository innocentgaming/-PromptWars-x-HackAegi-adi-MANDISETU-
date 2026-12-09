import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import { prisma } from './lib/prisma.js';

function randomPhone(): string {
  return `9${Math.floor(100000000 + Math.random() * 899999999)}`;
}

describe('MANDISETU Phase 2 Extended Route Coverage', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('covers price-comparison, transport-costs, commodities/markets, and market-prices/trends', async () => {
    const commRes = await app.inject({ method: 'GET', url: '/api/v1/commodities?limit=10' });
    expect(commRes.statusCode).toBe(200);
    // Second call hits TTL cache
    const commCached = await app.inject({ method: 'GET', url: '/api/v1/commodities?limit=10' });
    expect(commCached.statusCode).toBe(200);

    const marketsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/commodities/markets?state=Maharashtra',
    });
    expect(marketsRes.statusCode).toBe(200);
    expect(marketsRes.json().data.items.length).toBeGreaterThan(0);

    const onion = await prisma.commodity.findFirstOrThrow({ where: { name: 'Onion' } });

    const compareRes = await app.inject({
      method: 'GET',
      url: `/api/v1/price-comparison?commodityId=${onion.id}&grade=A&quantity=15&sortBy=netRealization`,
    });
    expect(compareRes.statusCode).toBe(200);
    expect(compareRes.json().data.length).toBeGreaterThan(0);
    expect(compareRes.json().data[0].rankingBreakdown).toBeDefined();

    const trendsRes = await app.inject({
      method: 'GET',
      url: `/api/v1/market-prices/trends?commodityId=${onion.id}&days=30`,
    });
    expect(trendsRes.statusCode).toBe(200);
    expect(trendsRes.json().data.summary.count).toBeGreaterThan(0);

    const transportRes = await app.inject({
      method: 'POST',
      url: '/api/v1/transport-costs/estimate',
      payload: { distanceKm: 60, quantityQuintals: 20, vehicleType: 'MINI_TRUCK' },
    });
    expect(transportRes.statusCode).toBe(200);
    expect(transportRes.json().data.estimatedFreight).toBe(3000);
  });

  it('covers auth profile/password/sessions, farmers GET/PUT, net-realization history, and notifications', async () => {
    const phone = randomPhone();
    const regRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Coverage Farmer',
        phone,
        password: 'Password123!',
        role: 'FARMER',
        preferredLocale: 'en',
      },
    });
    const token = regRes.json().data.token as string;
    const userId = regRes.json().data.user.id as string;

    // Profile PATCH & sessions GET & password POST
    const patchMe = await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${token}` },
      payload: { name: 'Updated Farmer', preferredLocale: 'mr' },
    });
    expect(patchMe.statusCode).toBe(200);
    expect(patchMe.json().data.preferredLocale).toBe('mr');

    const sessions = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/sessions',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(sessions.statusCode).toBe(200);
    expect(sessions.json().data.length).toBeGreaterThan(0);

    const pwdChange = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/password',
      headers: { authorization: `Bearer ${token}` },
      payload: { currentPassword: 'Password123!', newPassword: 'NewPassword123!' },
    });
    expect(pwdChange.statusCode).toBe(200);

    // Farmer profile PUT & GET
    await app.inject({
      method: 'PUT',
      url: '/api/v1/farmers/me',
      headers: { authorization: `Bearer ${token}` },
      payload: { district: 'Pune', state: 'Maharashtra', primaryCrops: 'Tomato' },
    });
    const farmerGet = await app.inject({
      method: 'GET',
      url: '/api/v1/farmers/me',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(farmerGet.statusCode).toBe(200);

    // Net realization calculate (authenticated) + history
    await app.inject({
      method: 'POST',
      url: '/api/v1/net-realization/calculate',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        commodityName: 'Tomato',
        grade: 'A',
        unit: 'QUINTAL',
        quantity: 10,
        quotedPricePerUnit: 2000,
        distanceKm: 25,
      },
    });
    const histRes = await app.inject({
      method: 'GET',
      url: '/api/v1/net-realization/history',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(histRes.statusCode).toBe(200);

    // Notifications list + read + read-all
    const notif = await prisma.notification.create({
      data: { userId, title: 'Test Alert', body: 'Price alert' },
    });
    const notifList = await app.inject({
      method: 'GET',
      url: '/api/v1/notifications',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(notifList.statusCode).toBe(200);
    expect(notifList.json().data.length).toBe(1);

    await app.inject({
      method: 'PATCH',
      url: `/api/v1/notifications/${notif.id}/read`,
      headers: { authorization: `Bearer ${token}` },
    });
    const readAll = await app.inject({
      method: 'PATCH',
      url: '/api/v1/notifications/read-all',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(readAll.statusCode).toBe(200);
  });

  it('covers admin overview, audit-logs, sources, and gemini usage', async () => {
    const adminLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { phone: '9800000000', password: 'Mandisetu@2026' },
    });
    const adminToken = adminLogin.json().data.token as string;

    for (const url of [
      '/api/v1/admin/analytics/overview',
      '/api/v1/admin/audit-logs',
      '/api/v1/admin/sources',
      '/api/v1/gemini/usage',
      '/api/v1/buyers/requirements',
    ]) {
      const res = await app.inject({
        method: 'GET',
        url,
        headers: { authorization: `Bearer ${adminToken}` },
      });
      expect(res.statusCode).toBe(200);
    }

    const onion = await prisma.commodity.findFirstOrThrow({ where: { name: 'Onion' } });
    const forecastRes = await app.inject({
      method: 'GET',
      url: `/api/v1/forecasts?commodityId=${onion.id}&horizonDays=7`,
    });
    expect(forecastRes.statusCode).toBe(200);

    const existingOrder = await prisma.order.findFirst();
    if (existingOrder) {
      const txList = await app.inject({
        method: 'GET',
        url: `/api/v1/transactions/order/${existingOrder.id}`,
        headers: { authorization: `Bearer ${adminToken}` },
      });
      expect(txList.statusCode).toBe(200);

      const txAdd = await app.inject({
        method: 'POST',
        url: `/api/v1/transactions/order/${existingOrder.id}/events`,
        headers: { authorization: `Bearer ${adminToken}` },
        payload: { eventType: 'QUALITY_CHECKED', description: 'Moisture verified at 11%' },
      });
      expect(txAdd.statusCode).toBe(201);
    }
  });
});
