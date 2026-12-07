# NestJS 11 + BullMQ + Bull Board + PostgreSQL + Redis (Production Railway Starter)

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

## Build & Audit With AI Coding Agents (Claude Code, Cursor, Codex)

Extending this NestJS + BullMQ stack with AI coding agents?

* 🏗️ **[Autonomous Backend Architect: 15 Production Agent Skills for NestJS & Node.js ($6)](https://aymenkani.gumroad.com/l/agent-skills-nodejs-nestjs-enterprise)** — 58 technical playbooks for NestJS DI/lifecycle, BullMQ + DLQs, Prisma/Drizzle ACID transactions, Redis Lua rate limiting, circuit breakers & OpenTelemetry.
* 🛡️ **[AI Code Auditing & Full-Stack Security: 13 Production Agent Skills ($15)](https://aymenkani.gumroad.com/l/ai-security-auditing-agent-skills)** — 39 AppSec playbooks for auditing AI-generated PRs, BOLA/IDOR, RLS, Auth/JWT, SSRF, Stripe TOCTOU, Docker & CI/CD.
* 🚀 **[The Autonomous Engineering & Security Suite (3-in-1 — $19, $37 Value)](https://aymenkani.gumroad.com/l/autonomous-engineering-security-suite)** — All 28 Production Agent Skills + 4-Hour AI-Era Code Auditing Video Course & 12 PDFs.
* ⚡ **Free Open-Source Pre-Ship Security Scanner:** Run `npx ai-code-audit-lite scan .` ([github.com/aymenkani/ai-code-audit-lite](https://github.com/aymenkani/ai-code-audit-lite))

## License

MIT
