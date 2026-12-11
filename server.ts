import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './server/app.ts';
import { env } from './server/config/env.ts';
import { disconnectPrisma } from './server/config/prisma.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function bootstrap(): Promise<void> {
  const isProd = env.nodeEnv === 'production';

  let viteServer: { middlewares: express.RequestHandler; close: () => Promise<void> } | undefined;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    viteServer = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
  }

  const app = createApp({
    registerFrontend: (expressApp) => {
      if (!isProd && viteServer) {
        expressApp.use(viteServer.middlewares);
        return;
      }

      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        expressApp.use(express.static(distDir));
        expressApp.get('*', (req, res, next) => {
          if (req.path.startsWith('/api') || req.path === '/health') {
            next();
            return;
          }
          res.sendFile(path.join(distDir, 'index.html'));
        });
      }
    },
  });

  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      if (viteServer) {
        await viteServer.close();
      }
      await disconnectPrisma();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch(async (error) => {
  console.error('Failed to start server:', error);
  await disconnectPrisma();
  process.exit(1);
});
