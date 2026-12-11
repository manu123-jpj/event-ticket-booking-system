import 'dotenv/config';

export interface AppEnv {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
}

const defaultDatabaseUrl = 'file:./dev.db';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = defaultDatabaseUrl;
}

export const env: AppEnv = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL,
};
