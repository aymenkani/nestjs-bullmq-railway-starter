import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OptionalApiKeyGuard } from './api-key.guard';
import { CreateJobDto } from './dto/create-job.dto';
import { ListJobsQueryDto } from './dto/list-jobs.dto';
import { JobsService } from './jobs.service';

@ApiTags('Jobs')
@Controller('api/v1/jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @UseGuards(OptionalApiKeyGuard)
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Enqueue a background job into BullMQ and persist its audit record in PostgreSQL' })
  @ApiHeader({
    name: 'idempotency-key',
    required: false,
    description: 'Optional idempotency key to prevent duplicate job creation on retries.',
  })
  @ApiHeader({
    name: 'x-api-key',
    required: false,
    description: 'Required only when API_KEY environment variable is configured.',
  })
  async enqueue(
    @Body() dto: CreateJobDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.jobsService.enqueue(dto, idempotencyKey);
  }

  @Get()
  @ApiOperation({ summary: 'List paginated job execution history from PostgreSQL' })
  async list(@Query() query: ListJobsQueryDto) {
    return this.jobsService.list(query);
  }

  @Get('stats/summary')
  @ApiOperation({ summary: 'Live BullMQ queue & Dead-Letter Queue job counts from Redis' })
  async summary() {
    return this.jobsService.getSummary();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Inspect a single job execution record by UUID' })
  async findById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.jobsService.findById(id);
  }
}
