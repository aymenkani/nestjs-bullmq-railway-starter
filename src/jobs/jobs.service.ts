import crypto from 'node:crypto';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service';
import { JobRun, jobRuns } from '../database/schema';
import { TASKS_QUEUE } from '../queues/queue.constants';
import { QueueService } from '../queues/queue.service';
import { CreateJobDto } from './dto/create-job.dto';
import { ListJobsQueryDto } from './dto/list-jobs.dto';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly database: DatabaseService,
    private readonly queueService: QueueService,
  ) {}

  async enqueue(dto: CreateJobDto, idempotencyKey?: string): Promise<{ job: JobRun; replayed: boolean }> {
    const cleanKey = idempotencyKey?.trim() || null;

    if (cleanKey) {
      const existing = await this.database.db
        .select()
        .from(jobRuns)
        .where(eq(jobRuns.idempotencyKey, cleanKey))
        .limit(1);

      if (existing.length > 0) {
        return { job: existing[0], replayed: true };
      }
    }

    const jobRunId = crypto.randomUUID();

    // Persist audit row BEFORE enqueueing so a fast worker never races ahead of the INSERT
    const [created] = await this.database.db
      .insert(jobRuns)
      .values({
        id: jobRunId,
        queueName: TASKS_QUEUE,
        jobName: dto.type,
        bullJobId: jobRunId,
        idempotencyKey: cleanKey,
        status: 'queued',
        attempts: 0,
        payload: dto.data,
      })
      .returning();

    try {
      await this.queueService.tasksQueue.add(
        dto.type,
        {
          jobRunId,
          type: dto.type,
          data: dto.data,
        },
        {
          jobId: jobRunId,
          delay: dto.delayMs ?? 0,
          ...(dto.attempts ? { attempts: dto.attempts } : {}),
        },
      );
    } catch (err) {
      // Clean up orphaned queued row so the caller can safely retry with the same idempotency key
      await this.database.db.delete(jobRuns).where(eq(jobRuns.id, jobRunId)).catch((cleanupErr) => {
        this.logger.error(`Failed to clean up orphaned job_runs row ${jobRunId}`, cleanupErr);
      });
      throw err;
    }

    return { job: created, replayed: false };
  }

  async list(query: ListJobsQueryDto): Promise<{ items: JobRun[]; limit: number; offset: number }> {
    const baseQuery = this.database.db.select().from(jobRuns);
    const items = query.status
      ? await baseQuery
          .where(eq(jobRuns.status, query.status))
          .orderBy(desc(jobRuns.createdAt))
          .limit(query.limit)
          .offset(query.offset)
      : await baseQuery
          .orderBy(desc(jobRuns.createdAt))
          .limit(query.limit)
          .offset(query.offset);

    return { items, limit: query.limit, offset: query.offset };
  }

  async findById(id: string): Promise<JobRun> {
    const rows = await this.database.db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.id, id))
      .limit(1);

    if (rows.length === 0) {
      throw new NotFoundException(`Job run ${id} not found`);
    }
    return rows[0];
  }

  async getSummary() {
    return this.queueService.getQueueCounts();
  }
}
