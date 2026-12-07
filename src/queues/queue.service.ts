import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { createRedisConnection, TASKS_DLQ, TASKS_QUEUE } from './queue.constants';

export interface TaskJobPayload {
  jobRunId: string;
  type: 'email' | 'report' | 'webhook' | 'fail-demo';
  data: Record<string, unknown>;
}

@Injectable()
export class QueueService implements OnApplicationShutdown {
  private readonly logger = new Logger(QueueService.name);
  public readonly redis: IORedis;
  public readonly tasksQueue: Queue<TaskJobPayload>;
  public readonly dlqQueue: Queue<Record<string, unknown>>;

  constructor() {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      throw new Error('REDIS_URL is required');
    }

    this.redis = createRedisConnection(redisUrl);

    this.tasksQueue = new Queue<TaskJobPayload>(TASKS_QUEUE, {
      connection: this.redis,
      defaultJobOptions: {
        attempts: Math.min(Math.max(Number(process.env.JOB_MAX_ATTEMPTS ?? 3), 1), 10),
        backoff: {
          type: 'exponential',
          delay: 1500,
        },
        removeOnComplete: { count: 500, age: 86_400 },
        removeOnFail: { count: 1000, age: 604_800 },
      },
    });

    this.dlqQueue = new Queue<Record<string, unknown>>(TASKS_DLQ, {
      connection: this.redis,
      defaultJobOptions: {
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 1000 },
      },
    });
  }

  async ping(): Promise<boolean> {
    const pong = await this.redis.ping();
    return pong === 'PONG';
  }

  async getQueueCounts(): Promise<{
    tasks: Record<string, number>;
    dlq: Record<string, number>;
  }> {
    const [tasks, dlq] = await Promise.all([
      this.tasksQueue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed'),
      this.dlqQueue.getJobCounts('waiting', 'completed', 'failed'),
    ]);
    return { tasks, dlq };
  }

  async onApplicationShutdown(): Promise<void> {
    this.logger.log('Closing BullMQ queues and Redis connection...');
    await this.tasksQueue.close();
    await this.dlqQueue.close();
    await this.redis.quit();
  }
}
