import test from 'node:test';
import assert from 'node:assert/strict';
import 'reflect-metadata';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { loadConfig } from '../src/config/env';
import { safeEqual } from '../src/queues/bull-board';
import { CreateJobDto } from '../src/jobs/dto/create-job.dto';

test('loadConfig enforces required env vars and Bull Board password length', () => {
  const prev = { ...process.env };
  try {
    process.env.APP_MODE = 'api';
    process.env.DATABASE_URL = 'postgresql://postgres:pass@localhost:5432/railway';
    process.env.REDIS_URL = 'redis://localhost:6379';
    process.env.BULL_BOARD_PASS = 'short';
    assert.throws(() => loadConfig(), /BULL_BOARD_PASS/);

    process.env.BULL_BOARD_PASS = 'a-strong-generated-password-1234';
    const cfg = loadConfig();
    assert.equal(cfg.appMode, 'api');
    assert.equal(cfg.port, 3000);
    assert.equal(cfg.workerConcurrency, 5);
  } finally {
    process.env = prev;
  }
});

test('safeEqual compares equal and unequal strings accurately', () => {
  assert.equal(safeEqual('super-secret-value', 'super-secret-value'), true);
  assert.equal(safeEqual('super-secret-value', 'super-secret-valuX'), false);
  assert.equal(safeEqual('short', 'much-longer-string'), false);
});

test('CreateJobDto validates allowed job types and bounds', async () => {
  const valid = plainToInstance(CreateJobDto, {
    type: 'email',
    data: { to: 'dev@example.com' },
    attempts: 3,
  });
  assert.equal((await validate(valid)).length, 0);

  const invalid = plainToInstance(CreateJobDto, {
    type: 'shell-exec',
    data: 'not-an-object',
    attempts: 99,
  });
  const errors = await validate(invalid);
  assert.ok(errors.length >= 2);
});
