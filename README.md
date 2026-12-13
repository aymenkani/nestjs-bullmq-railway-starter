# NestJS 11 + BullMQ + Bull Board + PostgreSQL + Redis (Production Railway Starter)

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/nestjs-11-bullmq-worker-bull-board-postg?referralCode=2psx_t)

A 4-service, production-ready **NestJS 11** backend starter template engineered for 1-click deployment on **Railway**—with zero required inputs, auto-generated secrets, isolated API and background worker containers, Dead-Letter Queue (DLQ) routing, PostgreSQL job auditing via Drizzle ORM, OpenAPI Swagger docs, and a Basic-Auth-protected Bull Board dashboard.

---

## Architecture (4 Railway Services, 1 Repo)

```text
[Clients] ──► [api (NestJS 11 HTTP + Swagger /docs + Bull Board /admin/queues)]
                   │                             │
                   ▼                             ▼
           [Postgres 18]                  [Redis 8 / BullMQ]
            (job_runs)                  (tasks + tasks-dlq)
                   ▲                             │
                   │                             ▼
           [worker (NestJS Standalone BullMQ Consumer, APP_MODE=worker)]
```

* **`api` (`APP_MODE=api`):** Express HTTP API, Helmet, strict `ValidationPipe`, OpenAPI `/docs`, `/health` readiness probe (Postgres + Redis), Idempotency-Key deduplication on `POST /api/v1/jobs`, and Bull Board UI at `/admin/queues` (protected via constant-time Basic Auth).
* **`worker` (`APP_MODE=worker`):** Separate horizontally scalable NestJS standalone worker consuming `tasks` concurrently with exponential backoff retries, PostgreSQL outcome persistence (`queued -> active -> completed | retrying -> dead_letter`), and automatic Dead-Letter Queue (`tasks-dlq`) routing on exhaustion.
* **`Postgres`:** Managed Railway PostgreSQL 18 with persistent volume and private networking (`DATABASE_URL`).
* **`Redis`:** Managed Railway Redis 8 with persistent volume and private networking (`REDIS_URL`, dual-stack `family: 0` enabled for `*.railway.internal`).

---

## Endpoints

| Endpoint | Description |
| :--- | :--- |
| `GET /` | Service summary and quick links |
| `GET /health` | Live readiness check (PostgreSQL `SELECT 1` + Redis `PING` + BullMQ queue counts) |
| `GET /docs` | Interactive OpenAPI / Swagger UI |
| `GET /admin/queues` | Bull Board dashboard (Basic Auth: `BULL_BOARD_USER` / `BULL_BOARD_PASS`) |
| `POST /api/v1/jobs` | Enqueue `email`, `report`, `webhook`, or `fail-demo` (supports `Idempotency-Key` & optional `x-api-key`) |
| `GET /api/v1/jobs` | Paginated job audit history from PostgreSQL (`?limit=20&offset=0&status=completed`) |
| `GET /api/v1/jobs/:id` | Inspect a single job run by UUID |
| `GET /api/v1/jobs/stats/summary` | Live BullMQ & DLQ counts |

---

## Quick Local Setup

```bash
cp .env.example .env
npm install
npm run build

# Terminal 1 — API + Swagger + Bull Board
APP_MODE=api npm start

# Terminal 2 — Standalone BullMQ Worker
APP_MODE=worker npm start
```

---

## Companion Agent Skills & Production Playbooks (Claude Code, Cursor, Codex)

* **[Autonomous Backend Architect (15 NestJS & Node.js Agent Skills, 58 Playbooks)](https://aymenkani.gumroad.com/l/agent-skills-nodejs-nestjs-enterprise)** — Technical playbooks for NestJS DI/lifecycle, BullMQ + DLQs, Prisma/Drizzle ACID transactions, Redis Lua rate limiting, circuit breakers & OpenTelemetry.
* **[AI Code Auditing & Full-Stack Security (13 Agent Skills, 39 Playbooks)](https://aymenkani.gumroad.com/l/ai-security-auditing-agent-skills)** — AppSec playbooks for auditing AI-generated PRs, BOLA/IDOR, RLS, Auth/JWT, SSRF, Stripe TOCTOU, Docker & CI/CD.
* **[The Autonomous Engineering & Security Suite (28 Agent Skills + 4-Hr Code Auditing Course)](https://aymenkani.gumroad.com/l/autonomous-engineering-security-suite)** — Complete bundle with all 28 production agent skills, video walkthroughs & 12 visual PDFs.
* **Free Open-Source Pre-Ship Security Scanner:** Run `npx ai-code-audit-lite scan .` ([github.com/aymenkani/ai-code-audit-lite](https://github.com/aymenkani/ai-code-audit-lite))

## License

MIT
