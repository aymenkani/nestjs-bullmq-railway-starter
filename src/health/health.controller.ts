import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DatabaseService } from '../database/database.service';
import { QueueService } from '../queues/queue.service';

@ApiTags('Health')
@Controller()
export class HealthController {
  constructor(
    private readonly database: DatabaseService,
    private readonly queueService: QueueService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Service overview and quick links' })
  root() {
    return {
      name: 'NestJS 11 + BullMQ + Bull Board + PostgreSQL + Redis Starter',
      mode: process.env.APP_MODE ?? 'api',
      endpoints: {
        health: '/health',
        swagger: '/docs',
        bullBoard: '/admin/queues',
        enqueueJob: 'POST /api/v1/jobs',
        listJobs: 'GET /api/v1/jobs',
        queueStats: 'GET /api/v1/jobs/stats/summary',
      },
    };
  }

  @Get('health')
  @ApiOperation({ summary: 'Readiness probe checking PostgreSQL and Redis connectivity' })
  async health() {
    try {
      const [postgresOk, redisOk, queues] = await Promise.all([
        this.database.ping(),
        this.queueService.ping(),
        this.queueService.getQueueCounts(),
      ]);

      if (!postgresOk || !redisOk) {
        throw new ServiceUnavailableException({ status: 'degraded', postgresOk, redisOk });
      }

      return {
        status: 'ok',
        uptimeSeconds: Math.floor(process.uptime()),
        checks: { postgres: 'up', redis: 'up' },
        queues,
      };
    } catch (err) {
      throw new ServiceUnavailableException({
        status: 'error',
        message: err instanceof Error ? err.message : 'Health check failed',
      });
    }
  }
}
