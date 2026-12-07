import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { JobsModule } from './jobs/jobs.module';
import { QueuesModule } from './queues/queues.module';

@Module({
  imports: [DatabaseModule, QueuesModule, HealthModule, JobsModule],
})
export class AppModule {}
