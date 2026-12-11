import { beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../server/app.ts';
import { prisma } from '../server/config/prisma.ts';

describe('Events API (/api/events)', () => {
  const app = createApp();

  let adminToken: string;
  let userToken: string;

  const futureDate = (daysAhead: number): string =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  const pastDate = (daysAgo: number): string =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    await prisma.booking.deleteMany({
      where: {
        event: {
          eventCode: {
            startsWith: 'EVT-TEST-',
          },
        },
      },
    });
    await prisma.event.deleteMany({
      where: {
        eventCode: {
          startsWith: 'EVT-TEST-',
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        email: {
          endsWith: '@events-api.test',
        },
      },
    });

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Events Admin',
      email: 'admin@events-api.test',
      password: 'AdminPassword123!',
      role: 'ADMIN',
    });
    adminToken = adminRes.body.token as string;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Events User',
      email: 'user@events-api.test',
      password: 'UserPassword123!',
      role: 'USER',
    });
    userToken = userRes.body.token as string;
  });

  describe('Route Protection & RBAC', () => {
    it('returns 401 Unauthorized for unauthenticated requests to GET /api/events and GET /api/events/search', async () => {
      const listRes = await request(app).get('/api/events');
      expect(listRes.status).toBe(401);
      expect(listRes.body.success).toBe(false);

      const searchRes = await request(app).get('/api/events/search?category=Music');
      expect(searchRes.status).toBe(401);
      expect(searchRes.body.success).toBe(false);

      const createRes = await request(app).post('/api/events').send({});
      expect(createRes.status).toBe(401);
    });

    it('returns 403 Forbidden when a non-admin USER attempts POST, PUT, or DELETE on /api/events', async () => {
      const created = await prisma.event.create({
        data: {
          eventCode: 'EVT-TEST-RBAC',
          name: 'RBAC Guard Event',
          venue: 'Main Hall',
          category: 'Conference',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 45,
          seatsAvailable: 100,
        },
      });

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-TEST-USER-DENIED',
          name: 'Blocked Event',
          venue: 'Studio A',
          category: 'Music',
          dateTime: futureDate(10),
          ticketPrice: 30,
          seatsAvailable: 50,
        });
      expect(createRes.status).toBe(403);
      expect(createRes.body.success).toBe(false);

      const updateRes = await request(app)
        .put(`/api/events/${created.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hijacked Name' });
      expect(updateRes.status).toBe(403);
      expect(updateRes.body.success).toBe(false);

      const deleteRes = await request(app)
        .delete(`/api/events/${created.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
      expect(deleteRes.body.success).toBe(false);
    });
  });

  describe('POST /api/events (Admin only)', () => {
    it('creates a new event and returns 201 with event details', async () => {
      const payload = {
        eventCode: 'EVT-TEST-001',
        name: 'Symphony Under the Stars',
        venue: 'City Amphitheater',
        category: 'Music',
        dateTime: futureDate(14),
        ticketPrice: 75.5,
        seatsAvailable: 250,
      };

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(response.status).toBe(201);
      expect(response.body.event).toMatchObject({
        eventCode: 'EVT-TEST-001',
        name: 'Symphony Under the Stars',
        venue: 'City Amphitheater',
        category: 'Music',
        ticketPrice: 75.5,
        seatsAvailable: 250,
      });
      expect(response.body.event.id).toEqual(expect.any(String));
    });

    it('rejects duplicate eventCode with 409 Conflict and a clear error message', async () => {
      const payload = {
        eventCode: 'EVT-TEST-DUP',
        name: 'Tech Summit',
        venue: 'Convention Center',
        category: 'Tech',
        dateTime: futureDate(20),
        ticketPrice: 120,
        seatsAvailable: 300,
      };

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(first.status).toBe(201);

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...payload,
          name: 'Another Tech Summit',
        });

      expect(second.status).toBe(409);
      expect(second.body.success).toBe(false);
      expect(second.body.error.message.toLowerCase()).toContain('eventcode');
    });

    it('rejects missing fields, negative ticketPrice, or invalid/negative seatsAvailable with 400 Bad Request', async () => {
      const invalidPayloads = [
        {
          eventCode: 'EVT-TEST-BAD-1',
          venue: 'Hall A',
          category: 'Music',
          dateTime: futureDate(5),
          ticketPrice: 25,
          seatsAvailable: 50,
        },
        {
          eventCode: 'EVT-TEST-BAD-2',
          name: 'Negative Price',
          venue: 'Hall A',
          category: 'Music',
          dateTime: futureDate(5),
          ticketPrice: -10,
          seatsAvailable: 50,
        },
        {
          eventCode: 'EVT-TEST-BAD-3',
          name: 'Negative Seats',
          venue: 'Hall A',
          category: 'Music',
          dateTime: futureDate(5),
          ticketPrice: 25,
          seatsAvailable: -5,
        },
        {
          eventCode: 'EVT-TEST-BAD-4',
          name: 'Fractional Seats',
          venue: 'Hall A',
          category: 'Music',
          dateTime: futureDate(5),
          ticketPrice: 25,
          seatsAvailable: 12.5,
        },
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(payload);
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }
    });
  });

  describe('GET /api/events (Authenticated)', () => {
    it('returns 200 with upcoming events only, excluding past events', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-TEST-PAST',
            name: 'Past Concert',
            venue: 'Old Arena',
            category: 'Music',
            dateTime: new Date(pastDate(3)),
            ticketPrice: 40,
            seatsAvailable: 100,
          },
          {
            eventCode: 'EVT-TEST-UP-1',
            name: 'Upcoming Jazz Night',
            venue: 'Blue Note',
            category: 'Music',
            dateTime: new Date(futureDate(3)),
            ticketPrice: 55,
            seatsAvailable: 80,
          },
          {
            eventCode: 'EVT-TEST-UP-2',
            name: 'Upcoming Comedy Show',
            venue: 'Laugh Factory',
            category: 'Comedy',
            dateTime: new Date(futureDate(10)),
            ticketPrice: 35,
            seatsAvailable: 120,
          },
        ],
      });

      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.events)).toBe(true);

      const codes = (response.body.events as Array<{ eventCode: string }>).map(
        (event) => event.eventCode,
      );
      expect(codes).toContain('EVT-TEST-UP-1');
      expect(codes).toContain('EVT-TEST-UP-2');
      expect(codes).not.toContain('EVT-TEST-PAST');
    });
  });

  describe('GET /api/events/search (Authenticated)', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-TEST-S1',
            name: 'Grand Symphony Night',
            venue: 'Madison Square Garden',
            category: 'Music',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 80,
            seatsAvailable: 200,
          },
          {
            eventCode: 'EVT-TEST-S2',
            name: 'Broadway Musical Gala',
            venue: 'Beacon Theater',
            category: 'Musical',
            dateTime: new Date(futureDate(12)),
            ticketPrice: 150,
            seatsAvailable: 150,
          },
          {
            eventCode: 'EVT-TEST-S3',
            name: 'Indie Rock Showcase',
            venue: 'Madison Club',
            category: 'Music',
            dateTime: new Date(futureDate(25)),
            ticketPrice: 35,
            seatsAvailable: 90,
          },
          {
            eventCode: 'EVT-TEST-S4',
            name: 'Standup Comedy Special',
            venue: 'Comedy Cellar',
            category: 'Comedy',
            dateTime: new Date(futureDate(8)),
            ticketPrice: 45,
            seatsAvailable: 60,
          },
        ],
      });
    });

    it('filters by partial, case-insensitive name and venue', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=symphony')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-TEST-S1',
      ]);

      const byVenue = await request(app)
        .get('/api/events/search?venue=madison')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      const venueCodes = (byVenue.body.events as Array<{ eventCode: string }>).map(
        (e) => e.eventCode,
      );
      expect(venueCodes).toContain('EVT-TEST-S1');
      expect(venueCodes).toContain('EVT-TEST-S3');
      expect(venueCodes).not.toContain('EVT-TEST-S2');
    });

    it('filters by exact, case-insensitive category', async () => {
      const byCategory = await request(app)
        .get('/api/events/search?category=music')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byCategory.status).toBe(200);
      const codes = (byCategory.body.events as Array<{ eventCode: string }>).map(
        (e) => e.eventCode,
      );
      expect(codes).toContain('EVT-TEST-S1');
      expect(codes).toContain('EVT-TEST-S3');
      expect(codes).not.toContain('EVT-TEST-S2');
      expect(codes).not.toContain('EVT-TEST-S4');
    });

    it('filters by date range (startDate and/or endDate)', async () => {
      const start = futureDate(7);
      const end = futureDate(15);

      const rangeRes = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(rangeRes.status).toBe(200);
      const codes = (rangeRes.body.events as Array<{ eventCode: string }>).map(
        (e) => e.eventCode,
      );
      expect(codes).toContain('EVT-TEST-S2');
      expect(codes).toContain('EVT-TEST-S4');
      expect(codes).not.toContain('EVT-TEST-S1');
      expect(codes).not.toContain('EVT-TEST-S3');
    });

    it('filters by price range (minPrice and/or maxPrice)', async () => {
      const priceRes = await request(app)
        .get('/api/events/search?minPrice=40&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);

      expect(priceRes.status).toBe(200);
      const codes = (priceRes.body.events as Array<{ eventCode: string }>).map(
        (e) => e.eventCode,
      );
      expect(codes).toContain('EVT-TEST-S1');
      expect(codes).toContain('EVT-TEST-S4');
      expect(codes).not.toContain('EVT-TEST-S2');
      expect(codes).not.toContain('EVT-TEST-S3');
    });

    it('filters accurately using combined criteria', async () => {
      const start = futureDate(1);
      const end = futureDate(15);

      const combinedRes = await request(app)
        .get(
          `/api/events/search?name=symphony&venue=garden&category=music&minPrice=50&maxPrice=100&startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`,
        )
        .set('Authorization', `Bearer ${userToken}`);

      expect(combinedRes.status).toBe(200);
      expect(combinedRes.body.events).toHaveLength(1);
      expect(combinedRes.body.events[0].eventCode).toBe('EVT-TEST-S1');
    });
  });

  describe('PUT /api/events/:id (Admin only)', () => {
    it('updates event details, allows keeping its own eventCode, rejects conflicting eventCode (409), and returns 404 for unknown ID', async () => {
      const first = await prisma.event.create({
        data: {
          eventCode: 'EVT-TEST-UPD-1',
          name: 'Original Event',
          venue: 'Venue One',
          category: 'Music',
          dateTime: new Date(futureDate(10)),
          ticketPrice: 50,
          seatsAvailable: 100,
        },
      });

      const second = await prisma.event.create({
        data: {
          eventCode: 'EVT-TEST-UPD-2',
          name: 'Second Event',
          venue: 'Venue Two',
          category: 'Sports',
          dateTime: new Date(futureDate(12)),
          ticketPrice: 60,
          seatsAvailable: 120,
        },
      });

      const updateSameCodeRes = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-TEST-UPD-1',
          name: 'Updated Event Title',
          ticketPrice: 65,
          seatsAvailable: 150,
        });

      expect(updateSameCodeRes.status).toBe(200);
      expect(updateSameCodeRes.body.event).toMatchObject({
        id: first.id,
        eventCode: 'EVT-TEST-UPD-1',
        name: 'Updated Event Title',
        ticketPrice: 65,
        seatsAvailable: 150,
      });

      const conflictRes = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: second.eventCode,
        });

      expect(conflictRes.status).toBe(409);
      expect(conflictRes.body.success).toBe(false);

      const notFoundRes = await request(app)
        .put('/api/events/non-existent-event-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost Event' });

      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.body.success).toBe(false);
    });
  });

  describe('DELETE /api/events/:id (Admin only)', () => {
    it('deletes an existing event and returns 404 for a non-existent event ID', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-TEST-DEL-1',
          name: 'Deletable Event',
          venue: 'Temp Venue',
          category: 'Art',
          dateTime: new Date(futureDate(7)),
          ticketPrice: 25,
          seatsAvailable: 40,
        },
      });

      const deleteRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect([200, 204]).toContain(deleteRes.status);

      const deletedRecord = await prisma.event.findUnique({ where: { id: event.id } });
      expect(deletedRecord).toBeNull();

      const missingRes = await request(app)
        .delete('/api/events/non-existent-event-id')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(missingRes.status).toBe(404);
      expect(missingRes.body.success).toBe(false);
    });
  });
});
