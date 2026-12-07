import IORedis from 'ioredis';

export const TASKS_QUEUE = 'tasks';
export const TASKS_DLQ = 'tasks-dlq';

export function createRedisConnection(redisUrl: string): IORedis {
  // family: 0 enables dual-stack IPv4/IPv6 lookup (required for Railway *.railway.internal)
  return new IORedis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    family: 0,
  });
}
