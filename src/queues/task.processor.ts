import { Injectable, Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { Job, Worker } from 'bullmq';
import { eq } from 'drizzle-orm';
import IORedis from 'ioredis';
import { DatabaseService } from '../database/database.service';
import { jobRuns } from '../database/schema';
import { createRedisConnection, TASKS_QUEUE } from './queue.constants';
import { QueueService, TaskJobPayload } from './queue.service';

@Injectable()
export class TaskProcessor implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(TaskProcessor.name);
  private worker: Worker<TaskJobPayload> | null = null;
  private workerRedis: IORedis | null = null;

  constructor(
    private readonly database: DatabaseService,
    private readonly queueService: QueueService,
  ) {}

  onModuleInit(): void {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      throw new Error('REDIS_URL is required');
    }

    const concurrency = Math.min(Math.max(Number(process.env.WORKER_CONCURRENCY ?? 5), 1), 50);
    this.workerRedis = createRedisConnection(redisUrl);

    this.worker = new Worker<TaskJobPayload>(
      TASKS_QUEUE,
      async (job) => this.processJob(job),
      {
        connection: this.workerRedis,
        concurrency,
        lockDuration: 30_000,
      },
    );

    this.worker.on('completed', (job) => {
      this.logger.log(`Job ${job.id} (${job.data.type}) completed`);
    });

    this.worker.on('failed', async (job, err) => {
      if (!job) return;
      await this.handleFailure(job, err);
    });

    this.logger.log(`BullMQ worker listening on "${TASKS_QUEUE}" (concurrency=${concurrency})`);
  }

  private async processJob(job: Job<TaskJobPayload>): Promise<Record<string, unknown>> {
    const { jobRunId, type, data } = job.data;
    const attemptNumber = job.attemptsMade + 1;

    await this.database.db
      .update(jobRuns)
      .set({
        status: 'active',
        attempts: attemptNumber,
        updatedAt: new Date(),
      })
      .where(eq(jobRuns.id, jobRunId));

    const startedAt = Date.now();
    let result: Record<string, unknown>;

    switch (type) {
      case 'email': {
        await this.simulateWork(250);
        result = {
          delivered: true,
          recipient: typeof data.to === 'string' ? data.to : 'demo@example.com',
          durationMs: Date.now() - startedAt,
        };
        break;
      }
      case 'report': {
        await this.simulateWork(600);
        result = {
          generated: true,
          format: typeof data.format === 'string' ? data.format : 'pdf',
          rowsProcessed: 1250,
          durationMs: Date.now() - startedAt,
        };
        break;
      }
      case 'webhook': {
        await this.simulateWork(350);
        result = {
          dispatched: true,
          event: typeof data.event === 'string' ? data.event : 'order.created',
          durationMs: Date.now() - startedAt,
        };
        break;
      }
      case 'fail-demo': {
        await this.simulateWork(150);
        throw new Error(`Simulated transient failure on attempt ${attemptNumber}`);
      }
      default: {
        throw new Error(`Unsupported job type: ${String(type)}`);
      }
    }

    await this.database.db
      .update(jobRuns)
      .set({
        status: 'completed',
        attempts: attemptNumber,
        result,
        errorMessage: null,
        updatedAt: new Date(),
        completedAt: new Date(),
      })
      .where(eq(jobRuns.id, jobRunId));

    return result;
  }

  private async handleFailure(job: Job<TaskJobPayload>, err: Error): Promise<void> {
    const maxAttempts = job.opts.attempts ?? 3;
    const exhausted = job.attemptsMade >= maxAttempts;
    const nextStatus = exhausted ? 'dead_letter' : 'retrying';

    this.logger.warn(
      `Job ${job.id} (${job.data.type}) failed on attempt ${job.attemptsMade}/${maxAttempts}: ${err.message}`,
    );

    await this.database.db
      .update(jobRuns)
      .set({
        status: nextStatus,
        attempts: job.attemptsMade,
        errorMessage: err.message.slice(0, 1000),
        updatedAt: new Date(),
        completedAt: exhausted ? new Date() : null,
      })
      .where(eq(jobRuns.id, job.data.jobRunId));

    if (exhausted) {
      await this.queueService.dlqQueue.add('dead-letter', {
        originalJobId: job.id,
        jobRunId: job.data.jobRunId,
        type: job.data.type,
        data: job.data.data,
        failedReason: err.message,
        failedAt: new Date().toISOString(),
      });
      this.logger.error(`Job ${job.id} routed to Dead-Letter Queue (tasks-dlq)`);
    }
  }

  private simulateWork(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async onApplicationShutdown(): Promise<void> {
    this.logger.log('Draining BullMQ worker gracefully...');
    if (this.worker) {
      await this.worker.close();
    }
    if (this.workerRedis) {
      await this.workerRedis.quit();
    }
  }
}
