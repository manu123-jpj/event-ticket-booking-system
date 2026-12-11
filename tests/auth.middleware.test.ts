import { beforeEach, describe, expect, it } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import { createApp } from '../server/app.ts';
import { prisma } from '../server/config/prisma.ts';
import { authenticate, requireRole } from '../server/middlewares/auth.middleware.ts';
import { errorMiddleware } from '../server/middlewares/error.middleware.ts';

describe('Auth & Admin RBAC Middlewares', () => {
  const authApiApp = createApp();

  function createProtectedTestApp() {
    const testApp = express();
    testApp.use(express.json());

    testApp.get('/protected', authenticate, (req, res) => {
      res.status(200).json({ user: req.user });
    });

    testApp.get('/admin-only', authenticate, requireRole('ADMIN'), (req, res) => {
      res.status(200).json({ message: 'Admin access granted', user: req.user });
    });

    testApp.use(errorMiddleware);
    return testApp;
  }

  const protectedApp = createProtectedTestApp();

  beforeEach(async () => {
    await prisma.user.deleteMany({
      where: {
        email: {
          endsWith: '@auth-mw.test',
        },
      },
    });
  });

  it('rejects requests without an Authorization header with 401 Unauthorized', async () => {
    const response = await request(protectedApp).get('/protected');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('rejects requests with malformed or invalid Bearer tokens with 401 Unauthorized', async () => {
    const malformedRes = await request(protectedApp)
      .get('/protected')
      .set('Authorization', 'Basic abc123');
    expect(malformedRes.status).toBe(401);

    const invalidTokenRes = await request(protectedApp)
      .get('/protected')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidTokenRes.status).toBe(401);
  });

  it('allows valid USER token on authenticated routes and rejects on admin-only routes with 403 Forbidden', async () => {
    const registerRes = await request(authApiApp).post('/api/auth/register').send({
      name: 'Standard User',
      email: 'user@auth-mw.test',
      password: 'UserPassword123!',
      role: 'USER',
    });

    expect(registerRes.status).toBe(201);
    const userToken = registerRes.body.token as string;

    const protectedRes = await request(protectedApp)
      .get('/protected')
      .set('Authorization', `Bearer ${userToken}`);
    expect(protectedRes.status).toBe(200);
    expect(protectedRes.body.user).toMatchObject({
      email: 'user@auth-mw.test',
      role: 'USER',
    });

    const adminRes = await request(protectedApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${userToken}`);
    expect(adminRes.status).toBe(403);
    expect(adminRes.body.success).toBe(false);
  });

  it('allows valid ADMIN token on admin-only routes with 200 OK', async () => {
    const registerRes = await request(authApiApp).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@auth-mw.test',
      password: 'AdminPassword123!',
      role: 'ADMIN',
    });

    expect(registerRes.status).toBe(201);
    const adminToken = registerRes.body.token as string;

    const adminRes = await request(protectedApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(adminRes.status).toBe(200);
    expect(adminRes.body.message).toBe('Admin access granted');
    expect(adminRes.body.user).toMatchObject({
      email: 'admin@auth-mw.test',
      role: 'ADMIN',
    });
  });
});
