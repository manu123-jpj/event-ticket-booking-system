import type { PrismaClient } from '@prisma/client';

export interface IHealthRepository {
  pingDatabase(): Promise<boolean>;
}

export class PrismaHealthRepository implements IHealthRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  async pingDatabase(): Promise<boolean> {
    await this.db.$queryRaw`SELECT 1`;
    return true;
  }
}
