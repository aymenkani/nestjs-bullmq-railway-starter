# Deploy and Host NestJS 11 + BullMQ Worker + Bull Board + PostgreSQL + Redis on Railway

NestJS 11 + BullMQ Worker + Bull Board + PostgreSQL + Redis is a production-ready 4-service backend starter template built with TypeScript, NestJS 11, BullMQ v5, Bull Board, Drizzle ORM, PostgreSQL 18, and Redis 8. It deploys in one click with zero required inputs, auto-generated secrets, isolated API and Worker containers, Dead-Letter Queue routing, and OpenAPI Swagger docs.

## About Hosting NestJS 11 + BullMQ Worker + Bull Board + PostgreSQL + Redis

Hosting NestJS 11 + BullMQ Worker + Bull Board + PostgreSQL + Redis on Railway provisions a complete production queue architecture over Railway private networking: an HTTP API service (`APP_MODE=api`), an independently scalable BullMQ Worker service (`APP_MODE=worker`), managed PostgreSQL 18 for persistent job audit history (`job_runs`), and managed Redis 8 for BullMQ queues and Dead-Letter Queues (`tasks-dlq`). Every deployment automatically generates a unique `BULL_BOARD_PASS` Basic Auth password along with database and Redis credentials, so you can open `/docs` to enqueue test jobs (including retries and DLQ demos) and monitor live execution in `/admin/queues` within 60 seconds.

## Common Use Cases

- **Production SaaS Backends:** Offload slow email sending, PDF/report generation, webhook delivery, and AI ingestion pipelines out of HTTP requests into horizontally scalable BullMQ workers.
- **Auditable Job Pipelines with Dead-Letter Queues:** Persist every job run (`queued`, `active`, `completed`, `retrying`, `dead_letter`) in PostgreSQL with `Idempotency-Key` deduplication and Bull Board monitoring.
- **Modular NestJS 11 Microservices:** Start from a hardened multi-stage non-root Docker setup with Helmet, strict DTO validation, graceful `SIGTERM` draining, and `/health` readiness probes.

## Dependencies for NestJS 11 + BullMQ Worker + Bull Board + PostgreSQL + Redis Hosting

- **PostgreSQL 18:** Managed Railway database with persistent volume storing `job_runs` execution records and idempotency keys via Drizzle ORM.
- **Redis 8:** Managed Railway Redis with persistent volume backing BullMQ job queues (`tasks`), Dead-Letter Queues (`tasks-dlq`), and Bull Board.
- **Node.js 22 (Multi-Stage Non-Root Docker):** Runs both the `api` and `worker` services from a single repository via `APP_MODE`.

### Deployment Dependencies

- [Source Code Repository on GitHub](https://github.com/aymenkani/nestjs-bullmq-railway-starter)
- [Free Open-Source Pre-Ship Security Scanner (`npx ai-code-audit-lite scan .`)](https://github.com/aymenkani/ai-code-audit-lite)

### Implementation Details

Once deployed, open your public `api` Railway domain:
- **`GET /docs`** — Interactive OpenAPI Swagger UI to enqueue test jobs (`email`, `report`, `webhook`, or `fail-demo` to see exponential retries and automatic Dead-Letter Queue routing).
- **`GET /admin/queues`** — Bull Board dashboard protected by constant-time Basic Auth (`BULL_BOARD_USER` / `BULL_BOARD_PASS` from your `api` service variables).
- **`GET /health`** — Live PostgreSQL + Redis readiness probe and queue counters.

**Companion Agent Skills & Production Playbooks (Claude Code, Cursor, Codex):**
- [Autonomous Backend Architect (15 NestJS & Node.js Agent Skills, 58 Playbooks)](https://aymenkani.gumroad.com/l/agent-skills-nodejs-nestjs-enterprise) — Deep playbooks covering NestJS architecture, BullMQ + DLQs, Prisma/Drizzle ACID transactions, Redis Lua rate limiting, circuit breakers & OpenTelemetry.
- [AI Code Auditing & Full-Stack Security (13 Agent Skills, 39 Playbooks)](https://aymenkani.gumroad.com/l/ai-security-auditing-agent-skills) — AppSec playbooks for auditing AI-generated PRs, BOLA/IDOR, RLS, Auth/JWT, SSRF, Stripe TOCTOU, Docker & CI/CD.
- [The Autonomous Engineering & Security Suite (28 Agent Skills + 4-Hr Code Auditing Course)](https://aymenkani.gumroad.com/l/autonomous-engineering-security-suite) — Complete bundle with all 28 production agent skills, video walkthroughs & 12 visual PDFs.

## Why Deploy NestJS 11 + BullMQ Worker + Bull Board + PostgreSQL + Redis on Railway?

Railway is a singular platform to deploy your infrastructure stack. Railway will host your infrastructure so you don't have to deal with configuration, while allowing you to vertically and horizontally scale it.

By deploying NestJS 11 + BullMQ Worker + Bull Board + PostgreSQL + Redis on Railway, you are one step closer to supporting a complete full-stack application with minimal burden. Host your servers, databases, AI agents, and more on Railway.
