import { afterAll } from '@jest/globals';
import { disconnectPrisma } from '../server/config/prisma.ts';

afterAll(async () => {
  await disconnectPrisma();
});
