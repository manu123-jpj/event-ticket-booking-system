import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { prisma } from '../config/prisma.ts';
import { ForbiddenError, UnauthorizedError } from '../errors/app.error.ts';
import { PrismaAuthRepository } from '../repositories/auth.repository.ts';
import { AuthService, type TokenClaims, type UserRole } from '../services/auth.service.ts';

export type AuthenticatedUser = TokenClaims;

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const defaultAuthService = new AuthService(new PrismaAuthRepository(prisma));

export function createAuthenticateMiddleware(authService: AuthService = defaultAuthService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or invalid Authorization header'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Missing authentication token'));
      return;
    }

    try {
      req.user = authService.verifyToken(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const authenticate: RequestHandler = createAuthenticateMiddleware();

export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient permissions for this resource'));
      return;
    }

    next();
  };
}

export const requireAdmin: RequestHandler = requireRole('ADMIN');
