import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { AuthController } from '../controllers/auth.controller.ts';
import { PrismaAuthRepository } from '../repositories/auth.repository.ts';
import { AuthService } from '../services/auth.service.ts';

export function createAuthRouter(): Router {
  const router = Router();
  const authRepository = new PrismaAuthRepository(prisma);
  const authService = new AuthService(authRepository);
  const authController = new AuthController(authService);

  router.post('/register', authController.register);
  router.post('/login', authController.login);

  return router;
}
