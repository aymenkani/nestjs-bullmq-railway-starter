import { Injectable, Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

@Injectable()
export class DatabaseService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  public readonly pool: Pool;
  public readonly db: NodePgDatabase<typeof schema>;

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is required');
    }

    this.pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    this.db = drizzle(this.pool, { schema });
  }

  async onModuleInit(): Promise<void> {
    await this.ensureSchemaWithRetry();
  }

  private async ensureSchemaWithRetry(maxAttempts = 15): Promise<void> {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.ensureSchema();
        return;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (attempt === maxAttempts) {
          this.logger.error(`PostgreSQL initialization failed after ${maxAttempts} attempts: ${message}`);
          throw err;
        }
        const delayMs = Math.min(1000 * attempt, 3000);
        this.logger.warn(
          `PostgreSQL not ready (attempt ${attempt}/${maxAttempts}): ${message}. Retrying in ${delayMs}ms...`,
        );
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  private async ensureSchema(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS job_runs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        queue_name TEXT NOT NULL,
        job_name TEXT NOT NULL,
        bull_job_id TEXT NOT NULL,
        idempotency_key TEXT,
        status TEXT NOT NULL DEFAULT 'queued',
        attempts INTEGER NOT NULL DEFAULT 0,
        payload JSONB NOT NULL DEFAULT '{}'::jsonb,
        result JSONB,
        error_message TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        completed_at TIMESTAMPTZ
      );
    `);

    await this.pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS job_runs_idempotency_key_idx
      ON job_runs (idempotency_key)
      WHERE idempotency_key IS NOT NULL;
    `);

    await this.pool.query(`
      CREATE INDEX IF NOT EXISTS job_runs_status_created_idx
      ON job_runs (status, created_at DESC);
    `);

    this.logger.log('PostgreSQL schema verified (job_runs ready)');
  }

  async ping(): Promise<boolean> {
    const res = await this.pool.query('SELECT 1 AS ok');
    return res.rowCount === 1;
  }

  async onApplicationShutdown(): Promise<void> {
    this.logger.log('Closing PostgreSQL connection pool...');
    await this.pool.end();
  }
}
