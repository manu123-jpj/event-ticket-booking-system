import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { BookingController } from '../controllers/booking.controller.ts';
import { authenticate } from '../middlewares/auth.middleware.ts';
import { PrismaBookingRepository } from '../repositories/booking.repository.ts';
import { PrismaEventRepository } from '../repositories/event.repository.ts';
import { BookingService } from '../services/booking.service.ts';

export function createBookingRouter(): Router {
  const router = Router();
  const bookingRepository = new PrismaBookingRepository(prisma);
  const eventRepository = new PrismaEventRepository(prisma);
  const bookingService = new BookingService(prisma, bookingRepository, eventRepository);
  const bookingController = new BookingController(bookingService);

  router.use(authenticate);

  router.get('/me', bookingController.getMyBookings);
  router.post('/:id/cancel', bookingController.cancelBooking);

  return router;
}
