import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';

describe('MANDISETU API Foundation', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns healthy status', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/health',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.data.status).toBe('healthy');
    expect(body.data.service).toBe('MANDISETU');
  });

  it('POST /api/v1/net-realization/calculate returns estimated breakdown with disclaimer', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/net-realization/calculate',
      payload: {
        commodityName: 'Onion',
        grade: 'A',
        unit: 'QUINTAL',
        quantity: 20,
        quotedPricePerUnit: 2200,
        distanceKm: 50,
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.meta.provenance).toBe('ESTIMATED_CALCULATION');
    expect(body.data.grossRevenue).toBe(44000);
    expect(body.data.estimatedNetRealization).toBeLessThan(44000);
  });

  it('GET /api/v1/i18n/locales returns supported languages', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/i18n/locales',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.supported).toContain('en');
    expect(body.data.supported).toContain('hi');
  });

  it('GET /api/v1/orders rejects unauthenticated requests', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/orders',
    });
    expect(res.statusCode).toBe(401);
    const body = res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('UNAUTHORIZED');
  });
});
