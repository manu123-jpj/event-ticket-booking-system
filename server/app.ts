import express, { type Express } from 'express';
import { errorMiddleware } from './middlewares/error.middleware.ts';
import { notFoundMiddleware } from './middlewares/notFound.middleware.ts';
import { createHealthRouter } from './routes/health.routes.ts';
import { createApiRouter } from './routes/index.ts';

export interface CreateAppOptions {
  registerFrontend?: (app: Express) => void;
}

export function createApp(options?: CreateAppOptions): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Primary health endpoint & modular API routes
  app.use('/health', createHealthRouter());
  app.use('/api', createApiRouter());

  // Optional frontend handler (Vite middleware in dev, static build in prod)
  if (options?.registerFrontend) {
    options.registerFrontend(app);
  }

  // Fallback 404 & centralized error handler
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}

export const app = createApp();
export default app;
