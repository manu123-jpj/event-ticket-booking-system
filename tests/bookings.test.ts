import { beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../server/app.ts';
import { prisma } from '../server/config/prisma.ts';

describe('Bookings & Seat Management API', () => {
  const app = createApp();

  let adminToken: string;
  let user1Token: string;
  let user1Id: string;
  let user2Token: string;
  let user2Id: string;

  const futureDate = (daysAhead: number): Date =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);

  const pastDate = (daysAgo: number): Date =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    await prisma.booking.deleteMany({
      where: {
        OR: [
          { event: { eventCode: { startsWith: 'EVT-BOOK-' } } },
          { user: { email: { endsWith: '@bookings-api.test' } } },
        ],
      },
    });
    await prisma.event.deleteMany({
      where: {
        eventCode: {
          startsWith: 'EVT-BOOK-',
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        email: {
          endsWith: '@bookings-api.test',
        },
      },
    });

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Bookings Admin',
      email: 'admin@bookings-api.test',
      password: 'AdminPassword123!',
      role: 'ADMIN',
    });
    adminToken = adminRes.body.token as string;

    const user1Res = await request(app).post('/api/auth/register').send({
      name: 'Booking User One',
      email: 'user1@bookings-api.test',
      password: 'UserPassword123!',
      role: 'USER',
    });
    user1Token = user1Res.body.token as string;
    user1Id = user1Res.body.user.id as string;

    const user2Res = await request(app).post('/api/auth/register').send({
      name: 'Booking User Two',
      email: 'user2@bookings-api.test',
      password: 'UserPassword123!',
      role: 'USER',
    });
    user2Token = user2Res.body.token as string;
    user2Id = user2Res.body.user.id as string;
  });

  describe('POST /api/events/:id/book', () => {
    it('books valid whole-number tickets, locks totalPrice, returns 201, and decrements seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-001',
          name: 'Acoustic Evening',
          venue: 'Town Hall',
          category: 'Music',
          dateTime: futureDate(7),
          ticketPrice: 45,
          seatsAvailable: 20,
        },
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(response.status).toBe(201);
      expect(response.body.booking).toMatchObject({
        userId: user1Id,
        eventId: event.id,
        tickets: 3,
        totalPrice: 135,
        status: 'CONFIRMED',
      });
      expect(response.body.booking.id).toEqual(expect.any(String));
      expect(response.body.booking.bookedAt).toEqual(expect.any(String));

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(17);
    });

    it('preserves locked totalPrice on existing bookings even after an Admin changes ticketPrice', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-PRICE-LOCK',
          name: 'Dynamic Price Show',
          venue: 'Grand Theater',
          category: 'Theater',
          dateTime: futureDate(10),
          ticketPrice: 50,
          seatsAvailable: 30,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking.totalPrice).toBe(100);

      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 120 });

      expect(updateRes.status).toBe(200);

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(myBookingsRes.status).toBe(200);
      expect(myBookingsRes.body.bookings[0].totalPrice).toBe(100);
    });

    it('rejects non-integer, zero, negative, or non-numeric ticket counts with 400 without modifying seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-BAD-COUNT',
          name: 'Validation Event',
          venue: 'Studio B',
          category: 'Workshop',
          dateTime: futureDate(5),
          ticketPrice: 25,
          seatsAvailable: 15,
        },
      });

      const invalidTickets = [1.5, 0, -2, 'two', null, undefined];

      for (const tickets of invalidTickets) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(15);
    });

    it('rejects booking more tickets than seatsAvailable with 400 without changing seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-OVERBOOK',
          name: 'Limited Capacity Event',
          venue: 'Small Club',
          category: 'Comedy',
          dateTime: futureDate(6),
          ticketPrice: 30,
          seatsAvailable: 4,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(4);
    });

    it('rejects booking an event whose dateTime has already passed with 400 Bad Request', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-PAST',
          name: 'Expired Show',
          venue: 'Old Hall',
          category: 'Music',
          dateTime: pastDate(1),
          ticketPrice: 40,
          seatsAvailable: 25,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);

      const unchangedEvent = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(25);
    });

    it('returns 404 Not Found for a non-existent event and 401 when unauthenticated', async () => {
      const unauthRes = await request(app)
        .post('/api/events/non-existent-id/book')
        .send({ tickets: 1 });
      expect(unauthRes.status).toBe(401);

      const notFoundRes = await request(app)
        .post('/api/events/non-existent-id/book')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.body.success).toBe(false);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds positive whole-number seats for ADMIN and rejects non-admin or invalid counts', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-SEATS',
          name: 'Expandable Arena Show',
          venue: 'City Arena',
          category: 'Sports',
          dateTime: futureDate(12),
          ticketPrice: 60,
          seatsAvailable: 10,
        },
      });

      const unauthRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .send({ seats: 50 });
      expect(unauthRes.status).toBe(401);

      const forbiddenRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ seats: 50 });
      expect(forbiddenRes.status).toBe(403);

      const invalidCounts = [0, -10, 4.5, 'fifty', null];
      for (const seats of invalidCounts) {
        const badRes = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats });
        expect(badRes.status).toBe(400);
        expect(badRes.body.success).toBe(false);
      }

      const addRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(addRes.status).toBe(200);
      expect(addRes.body.event.seatsAvailable).toBe(60);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(60);

      const missingRes = await request(app)
        .post('/api/events/non-existent-id/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 });
      expect(missingRes.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns 200 with only the authenticated user bookings including event details', async () => {
      const unauthRes = await request(app).get('/api/bookings/me');
      expect(unauthRes.status).toBe(401);

      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-MINE',
          name: 'Private Showcase',
          venue: 'Gallery One',
          category: 'Art',
          dateTime: futureDate(8),
          ticketPrice: 35,
          seatsAvailable: 40,
        },
      });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ tickets: 4 });

      const user1BookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(user1BookingsRes.status).toBe(200);
      expect(user1BookingsRes.body.bookings).toHaveLength(1);
      expect(user1BookingsRes.body.bookings[0]).toMatchObject({
        userId: user1Id,
        eventId: event.id,
        tickets: 2,
        totalPrice: 70,
        status: 'CONFIRMED',
      });
      expect(user1BookingsRes.body.bookings[0].event).toMatchObject({
        id: event.id,
        eventCode: 'EVT-BOOK-MINE',
        name: 'Private Showcase',
      });
      expect(
        (user1BookingsRes.body.bookings as Array<{ userId: string }>).every(
          (booking) => booking.userId === user1Id && booking.userId !== user2Id,
        ),
      ).toBe(true);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a confirmed booking owned by the user before the event starts and restores seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-CANCEL',
          name: 'Cancellable Concert',
          venue: 'Symphony Hall',
          category: 'Music',
          dateTime: futureDate(9),
          ticketPrice: 80,
          seatsAvailable: 12,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.booking.id as string;

      let eventAfterBook = await prisma.event.findUnique({ where: { id: event.id } });
      expect(eventAfterBook?.seatsAvailable).toBe(9);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking).toMatchObject({
        id: bookingId,
        status: 'CANCELLED',
      });

      eventAfterBook = await prisma.event.findUnique({ where: { id: event.id } });
      expect(eventAfterBook?.seatsAvailable).toBe(12);
    });

    it('rejects cancelling another user booking with 403 Forbidden', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-FORBID-CANCEL',
          name: 'Protected Booking Event',
          venue: 'Main Stage',
          category: 'Music',
          dateTime: futureDate(11),
          ticketPrice: 50,
          seatsAvailable: 20,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.booking.id as string;

      const cancelByOtherRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(cancelByOtherRes.status).toBe(403);
      expect(cancelByOtherRes.body.success).toBe(false);

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(18);
    });

    it('rejects cancelling an already CANCELLED booking with 400 without double-restoring seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-DOUBLE-CANCEL',
          name: 'Single Cancel Event',
          venue: 'Arena East',
          category: 'Tech',
          dateTime: futureDate(15),
          ticketPrice: 100,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 4 });

      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.booking.id as string;

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.success).toBe(false);

      const finalEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(finalEvent?.seatsAvailable).toBe(10);
    });

    it('rejects cancelling a booking for an event that has already started or passed with 400 Bad Request', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-STARTED',
          name: 'Already Started Event',
          venue: 'Civic Center',
          category: 'Conference',
          dateTime: pastDate(1),
          ticketPrice: 90,
          seatsAvailable: 15,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId: user1Id,
          eventId: pastEvent.id,
          tickets: 2,
          totalPrice: 180,
          status: 'CONFIRMED',
        },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.success).toBe(false);

      const unchangedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
      expect(unchangedBooking?.status).toBe('CONFIRMED');

      const unchangedEvent = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(15);
    });
  });
});
