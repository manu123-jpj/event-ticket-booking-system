import { describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../server/app.ts';
import type { IHealthRepository } from '../server/repositories/health.repository.ts';
import { HealthService } from '../server/services/health.service.ts';

describe('Health Endpoint & Error Middleware', () => {
  const app = createApp();

  it('GET /health returns 200 and reports database connected', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'event-ticket-booking-api',
      database: 'connected',
    });
    expect(typeof response.body.timestamp).toBe('string');
    expect(typeof response.body.uptimeSeconds).toBe('number');
  });

  it('GET /api/health returns 200 with the same health payload', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.database).toBe('connected');
  });

  it('GET /api/unknown-route returns structured 404 NotFoundError', async () => {
    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found: GET /api/unknown-route',
      },
    });
  });

  it('HealthService reports degraded when database ping fails', async () => {
    const failingRepo: IHealthRepository = {
      pingDatabase: async () => {
        throw new Error('Connection failed');
      },
    };
    const service = new HealthService(failingRepo);

    const status = await service.getHealth();

    expect(status.status).toBe('degraded');
    expect(status.database).toBe('disconnected');
  });
});
