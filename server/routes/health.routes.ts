import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { HealthController } from '../controllers/health.controller.ts';
import { PrismaHealthRepository } from '../repositories/health.repository.ts';
import { HealthService } from '../services/health.service.ts';

export function createHealthRouter(): Router {
  const router = Router();
  const healthRepository = new PrismaHealthRepository(prisma);
  const healthService = new HealthService(healthRepository);
  const healthController = new HealthController(healthService);

  router.get('/', healthController.check);

  return router;
}
