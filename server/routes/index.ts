import { Router } from 'express';
import { createAuthRouter } from './auth.routes.ts';
import { createHealthRouter } from './health.routes.ts';

export function createApiRouter(): Router {
  const router = Router();

  router.use('/health', createHealthRouter());
  router.use('/auth', createAuthRouter());

  return router;
}
