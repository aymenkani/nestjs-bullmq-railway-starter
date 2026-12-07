export interface AppConfig {
  appMode: 'api' | 'worker';
  port: number;
  databaseUrl: string;
  redisUrl: string;
  bullBoardUser: string;
  bullBoardPass: string;
  apiKey: string;
  workerConcurrency: number;
  jobMaxAttempts: number;
  corsOrigins: string[];
}

function requireEnv(name: string): string {
  const val = process.env[name]?.trim();
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

function parsePositiveInt(raw: string | undefined, fallback: number, max: number): number {
  const parsed = Number.parseInt(raw ?? '', 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

export function loadConfig(): AppConfig {
  const rawMode = (process.env.APP_MODE ?? 'api').trim().toLowerCase();
  if (rawMode !== 'api' && rawMode !== 'worker') {
    throw new Error(`Invalid APP_MODE "${rawMode}". Expected "api" or "worker".`);
  }

  const databaseUrl = requireEnv('DATABASE_URL');
  const redisUrl = requireEnv('REDIS_URL');

  const bullBoardUser = (process.env.BULL_BOARD_USER ?? 'admin').trim();
  const bullBoardPass = process.env.BULL_BOARD_PASS?.trim() ?? '';
  if (rawMode === 'api' && bullBoardPass.length < 12) {
    throw new Error(
      'BULL_BOARD_PASS must be set and at least 12 characters long when APP_MODE=api.',
    );
  }

  const corsOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    appMode: rawMode,
    port: parsePositiveInt(process.env.PORT, 3000, 65535),
    databaseUrl,
    redisUrl,
    bullBoardUser,
    bullBoardPass,
    apiKey: (process.env.API_KEY ?? '').trim(),
    workerConcurrency: parsePositiveInt(process.env.WORKER_CONCURRENCY, 5, 50),
    jobMaxAttempts: parsePositiveInt(process.env.JOB_MAX_ATTEMPTS, 3, 10),
    corsOrigins,
  };
}
