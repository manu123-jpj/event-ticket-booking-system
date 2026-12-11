import type { Role, User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from '../errors/app.error.ts';
import type { IAuthRepository } from '../repositories/auth.repository.ts';

export type UserRole = 'USER' | 'ADMIN';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthPayload {
  user: PublicUser;
  token: string;
}

export interface TokenClaims {
  userId: string;
  email: string;
  role: UserRole;
}

export interface RegisterInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  role?: unknown;
}

export interface LoginInput {
  email?: unknown;
  password?: unknown;
}

export interface IAuthService {
  register(input: RegisterInput): Promise<AuthPayload>;
  login(input: LoginInput): Promise<AuthPayload>;
  verifyToken(token: string): TokenClaims;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = new Set<UserRole>(['USER', 'ADMIN']);
const BCRYPT_ROUNDS = 10;

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}

export class AuthService implements IAuthService {
  private readonly authRepository: IAuthRepository;

  constructor(authRepository: IAuthRepository) {
    this.authRepository = authRepository;
  }

  async register(input: RegisterInput): Promise<AuthPayload> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new BadRequestError('Name is required');
    }

    if (!email || !EMAIL_PATTERN.test(email)) {
      throw new BadRequestError('A valid email address is required');
    }

    if (password.length < 8) {
      throw new BadRequestError('Password must be at least 8 characters long');
    }

    let role: UserRole = 'USER';
    if (input.role !== undefined) {
      if (typeof input.role !== 'string' || !VALID_ROLES.has(input.role as UserRole)) {
        throw new BadRequestError('Role must be USER or ADMIN');
      }
      role = input.role as UserRole;
    }

    const existing = await this.authRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    let createdUser: User;
    try {
      createdUser = await this.authRepository.createUser({
        name,
        email,
        passwordHash,
        role,
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictError('An account with this email already exists');
      }
      throw error;
    }

    const user = toPublicUser(createdUser);
    const token = this.signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return { user, token };
  }

  async login(input: LoginInput): Promise<AuthPayload> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !EMAIL_PATTERN.test(email) || !password) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const userRecord = await this.authRepository.findByEmail(email);
    if (!userRecord) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(password, userRecord.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = toPublicUser(userRecord);
    const token = this.signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return { user, token };
  }

  verifyToken(token: string): TokenClaims {
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      if (typeof decoded !== 'object' || decoded === null) {
        throw new UnauthorizedError('Invalid authentication token');
      }

      const { userId, email, role } = decoded as Partial<TokenClaims>;
      if (
        typeof userId !== 'string' ||
        typeof email !== 'string' ||
        typeof role !== 'string' ||
        !VALID_ROLES.has(role as UserRole)
      ) {
        throw new UnauthorizedError('Invalid authentication token');
      }

      return {
        userId,
        email,
        role: role as UserRole,
      };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }

  private signToken(claims: TokenClaims): string {
    return jwt.sign(claims, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }
}
