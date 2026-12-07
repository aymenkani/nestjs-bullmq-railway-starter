import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsObject, IsOptional, Max, Min } from 'class-validator';

export const ALLOWED_JOB_TYPES = ['email', 'report', 'webhook', 'fail-demo'] as const;
export type JobType = (typeof ALLOWED_JOB_TYPES)[number];

export class CreateJobDto {
  @ApiProperty({
    enum: ALLOWED_JOB_TYPES,
    example: 'email',
    description: 'Type of background job to enqueue. Use "fail-demo" to test retries & Dead-Letter Queue routing.',
  })
  @IsIn(ALLOWED_JOB_TYPES)
  type: JobType;

  @ApiProperty({
    example: { to: 'dev@example.com', subject: 'Welcome!' },
    description: 'Arbitrary JSON payload passed to the worker processor.',
  })
  @IsObject()
  data: Record<string, unknown>;

  @ApiPropertyOptional({
    example: 0,
    minimum: 0,
    maximum: 86_400_000,
    description: 'Optional delay in milliseconds before the worker runs this job.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(86_400_000)
  delayMs?: number;

  @ApiPropertyOptional({
    example: 3,
    minimum: 1,
    maximum: 10,
    description: 'Maximum retry attempts before routing to the Dead-Letter Queue.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  attempts?: number;
}
