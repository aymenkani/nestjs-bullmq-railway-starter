import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { QueuesModule } from './queues/queues.module';
import { TaskProcessor } from './queues/task.processor';

@Module({
  imports: [DatabaseModule, QueuesModule],
  providers: [TaskProcessor],
})
export class WorkerModule {}
