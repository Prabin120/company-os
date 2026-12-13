# DevOps & Reliability Checklist

Load this reference when planning deployments, CI/CD workflows, observability, background workers, or infrastructure configuration.

## 1. Production Readiness Gates
- **Health & Readiness Endpoints**: Separate shallow liveness checks from dependency-checking readiness checks (DB/cache reachability with short timeouts).
- **Structured Logging & Correlation**: Emit structured JSON logs with request/task IDs; never log credentials, tokens, `Authorization` headers, or raw PII.
- **Timeouts, Retries & Circuit Breakers**: Set explicit timeouts on outbound HTTP/SDK calls; retry only idempotent operations with exponential backoff and jitter.
- **Graceful Shutdown**: Handle `SIGTERM`/`SIGINT` to drain active requests and close DB/queue connections cleanly.

## 2. CI/CD & Cost Guardrails
- Keep CI pipelines deterministic: run `typecheck`, `lint`, unit/integration tests, and build verification on every PR.
- Avoid unnecessary always-on services when serverless/scheduled jobs or existing workers suffice.
- Estimate variable infra/API cost changes and consult `cfo-finance` (max 1 Boardroom round, `<= 200` words) when adding paid SaaS dependencies, heavy compute, or high-volume LLM calls.

## 3. Manual Deploy & Infra Handoff Policy
Per `.company-os/SAFETY_POLICY.md`, external mutations (`terraform apply`, `pulumi up`, `kubectl apply`/`delete`, `vercel --prod`, `fly deploy`, `prisma migrate deploy`) are **hard-blocked** even in `auto` mode.
- Workers may prepare or update declarative configs/Dockerfiles/GitHub Actions workflows when explicitly approved (`infra` high-risk flag).
- Always finish the plan with a **Manual Release Steps** block listing the exact commands for the user to inspect and execute themselves (e.g., `terraform plan` -> user runs `terraform apply`).
