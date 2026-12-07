import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { loadConfig } from './config/env';
import { createBasicAuthMiddleware, createBullBoardRouter } from './queues/bull-board';
import { QueueService } from './queues/queue.service';
import { WorkerModule } from './worker.module';

async function bootstrapApi() {
  const config = loadConfig();
  const logger = new Logger('BootstrapAPI');

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.enableShutdownHooks();
  app.set('trust proxy', 1);

  // Relax CSP strictly on /docs and /admin/queues for Swagger & Bull Board UI assets
  app.use((req: { path: string }, res: unknown, next: () => void) => {
    if (req.path.startsWith('/admin/queues') || req.path.startsWith('/docs')) {
      return next();
    }
    return helmet()(req as never, res as never, next);
  });

  if (config.corsOrigins.length > 0) {
    const allowed = new Set(config.corsOrigins);
    app.enableCors({
      origin: (origin, callback) => {
        if (!origin || allowed.has(origin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
    });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Mount Bull Board UI protected by constant-time Basic Auth
  const queueService = app.get(QueueService);
  const bullBoardPath = '/admin/queues';
  const bullBoardRouter = createBullBoardRouter(bullBoardPath, [
    queueService.tasksQueue,
    queueService.dlqQueue,
  ]);
  app.use(
    bullBoardPath,
    createBasicAuthMiddleware(config.bullBoardUser, config.bullBoardPass),
    bullBoardRouter,
  );

  // Mount OpenAPI Swagger UI
  const swaggerConfig = new DocumentBuilder()
    .setTitle('NestJS + BullMQ + PostgreSQL + Redis Starter')
    .setDescription(
      'Production-ready NestJS 11 API with BullMQ job queues, Dead-Letter Queue routing, Drizzle/PostgreSQL job auditing, and Bull Board UI.',
    )
    .setVersion('1.0.0')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  await app.listen(config.port, '0.0.0.0');
  logger.log(`API listening on 0.0.0.0:${config.port} (Swagger: /docs, Bull Board: /admin/queues, Health: /health)`);
}

async function bootstrapWorker() {
  loadConfig();
  const logger = new Logger('BootstrapWorker');
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();
  logger.log('Standalone BullMQ Worker booted and ready.');
}

async function main() {
  const mode = (process.env.APP_MODE ?? 'api').trim().toLowerCase();
  if (mode === 'worker') {
    await bootstrapWorker();
  } else {
    await bootstrapApi();
  }
}

main().catch((err) => {
  console.error('Fatal bootstrap error:', err);
  process.exit(1);
});
