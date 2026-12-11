import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { BookingController } from '../controllers/booking.controller.ts';
import { EventController } from '../controllers/event.controller.ts';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware.ts';
import { PrismaBookingRepository } from '../repositories/booking.repository.ts';
import { PrismaEventRepository } from '../repositories/event.repository.ts';
import { BookingService } from '../services/booking.service.ts';
import { EventService } from '../services/event.service.ts';

export function createEventRouter(): Router {
  const router = Router();
  const eventRepository = new PrismaEventRepository(prisma);
  const bookingRepository = new PrismaBookingRepository(prisma);
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(prisma, bookingRepository, eventRepository);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  router.use(authenticate);

  router.get('/search', eventController.search);
  router.get('/', eventController.listUpcoming);
  router.get('/:id', eventController.getById);

  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);

  router.post('/:id/book', bookingController.bookTickets);
  router.post('/:id/add-seats', requireAdmin, bookingController.addSeats);

  return router;
}
