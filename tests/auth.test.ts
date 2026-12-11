import { beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../server/app.ts';
import { prisma } from '../server/config/prisma.ts';

describe('Authentication API (/api/auth)', () => {
  const app = createApp();

  beforeEach(async () => {
    await prisma.user.deleteMany({
      where: {
        email: {
          endsWith: '@auth-api.test',
        },
      },
    });
  });

  describe('POST /api/auth/register', () => {
    it('registers a new USER by default, hashes the password, omits password fields, and returns 201 with a JWT', async () => {
      const payload = {
        name: 'Alice Example',
        email: 'alice@auth-api.test',
        password: 'StrongPassword123!',
      };

      const response = await request(app).post('/api/auth/register').send(payload);

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.token.split('.')).toHaveLength(3);
      expect(response.body.user).toMatchObject({
        name: 'Alice Example',
        email: 'alice@auth-api.test',
        role: 'USER',
      });
      expect(response.body.user.id).toEqual(expect.any(String));
      expect(response.body.user.password).toBeUndefined();
      expect(response.body.user.passwordHash).toBeUndefined();

      const savedUser = await prisma.user.findUnique({
        where: { email: 'alice@auth-api.test' },
      });
      expect(savedUser).not.toBeNull();
      expect(savedUser?.passwordHash).toBeDefined();
      expect(savedUser?.passwordHash).not.toBe(payload.password);
    });

    it('supports registering a user with ADMIN role when explicitly specified', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Admin User',
        email: 'admin@auth-api.test',
        password: 'AdminPassword123!',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(response.body.user).toMatchObject({
        name: 'Admin User',
        email: 'admin@auth-api.test',
        role: 'ADMIN',
      });
      expect(response.body.token).toEqual(expect.any(String));
    });

    it('rejects invalid role with 400 Bad Request', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Bad Role',
        email: 'badrole@auth-api.test',
        password: 'StrongPassword123!',
        role: 'SUPERADMIN',
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('rejects missing or invalid email/password/name fields with 400 Bad Request', async () => {
      const invalidPayloads = [
        { name: 'No Email', password: 'StrongPassword123!' },
        { name: 'Invalid Email', email: 'not-an-email', password: 'StrongPassword123!' },
        { name: 'Short Password', email: 'short@auth-api.test', password: '123' },
        { email: 'noname@auth-api.test', password: 'StrongPassword123!' },
      ];

      for (const payload of invalidPayloads) {
        const response = await request(app).post('/api/auth/register').send(payload);
        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
      }
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      const payload = {
        name: 'First User',
        email: 'duplicate@auth-api.test',
        password: 'StrongPassword123!',
      };

      const first = await request(app).post('/api/auth/register').send(payload);
      expect(first.status).toBe(201);

      const second = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'duplicate@auth-api.test',
        password: 'AnotherPassword123!',
      });

      expect(second.status).toBe(409);
      expect(second.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login@auth-api.test',
        password: 'CorrectPassword123!',
      });
    });

    it('authenticates valid credentials and returns 200 with user details and JWT token', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'login@auth-api.test',
        password: 'CorrectPassword123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.token.split('.')).toHaveLength(3);
      expect(response.body.user).toMatchObject({
        name: 'Login User',
        email: 'login@auth-api.test',
        role: 'USER',
      });
      expect(response.body.user.password).toBeUndefined();
      expect(response.body.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password with 401 Unauthorized', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'login@auth-api.test',
        password: 'WrongPassword123!',
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects non-existent email with 401 Unauthorized', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'missing@auth-api.test',
        password: 'CorrectPassword123!',
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });
});
