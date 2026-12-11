import { Router } from 'express';
import { createAuthRouter } from './auth.routes.ts';
import { createBookingRouter } from './booking.routes.ts';
import { createEventRouter } from './event.routes.ts';
import { createHealthRouter } from './health.routes.ts';

export function createApiRouter(): Router {
  const router = Router();

  router.use('/health', createHealthRouter());
  router.use('/auth', createAuthRouter());
  router.use('/events', createEventRouter());
  router.use('/bookings', createBookingRouter());

  return router;
}
