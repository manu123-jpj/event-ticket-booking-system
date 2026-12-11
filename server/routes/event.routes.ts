import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { EventController } from '../controllers/event.controller.ts';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware.ts';
import { PrismaEventRepository } from '../repositories/event.repository.ts';
import { EventService } from '../services/event.service.ts';

export function createEventRouter(): Router {
  const router = Router();
  const eventRepository = new PrismaEventRepository(prisma);
  const eventService = new EventService(eventRepository);
  const eventController = new EventController(eventService);

  router.use(authenticate);

  router.get('/search', eventController.search);
  router.get('/', eventController.listUpcoming);
  router.get('/:id', eventController.getById);

  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);

  return router;
}
