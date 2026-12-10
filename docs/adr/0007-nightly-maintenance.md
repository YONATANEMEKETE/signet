# Nightly maintenance runs on GitHub Actions, outside Render

Signet runs a scheduled GitHub Actions workflow at 03:00 UTC, with `workflow_dispatch` for manual runs, to perform maintenance that must not depend on the Render service being awake:

1. Delete Events older than 30 days for every Workspace, in batches, cascading to their Deliveries and Attempts. Delete expired `Idempotency-Key` records at the same time.
2. Reconcile each Workspace's 100 MB Event storage cap by deleting its oldest evictable Events until it is under the cap.
3. Reset the Demo workspace: delete its Events, Deliveries, Attempts, and `Idempotency-Key` records; reset Endpoint state; clear its Redis usage, rate-limit, and lock keys; and re-run the same idempotent `seedDemo()` entry point used at first deploy with `now` as the anchor.

The Demo reset exists because the Demo workspace is shared and Replay writes. More importantly, the seeded timelines are relative: without a reset, "2 minutes ago" becomes weeks old. The reset keeps the seven scenarios deterministic, re-anchors their timestamps, and clears accumulated usage. It preserves the Demo workspace, Endpoint IDs, and signing secrets, so bookmarked URLs and the demo Receiver continue to work.

GitHub Actions is free for the public repository, runs outside Render, connects directly to Postgres and Redis, and executes the same TypeScript seed and maintenance code as local development. It consumes no Render instance hours and no QStash messages or schedules. The nightly database connection also keeps the Supabase free project from pausing, replacing the separate weekly `select 1` ping.

Safety: the workflow triggers only on `schedule` and `workflow_dispatch` on the default branch, never on `pull_request`, so fork pull requests cannot read secrets. It uses `permissions: contents: read`, a `concurrency` group, and a 10-minute timeout. The reset step asserts that `DEMO_WORKSPACE_ID` belongs to a Workspace marked `is_demo` and aborts otherwise. Secrets are `DATABASE_URL`, `REDIS_URL`, and `DEMO_WORKSPACE_ID`; they are masked and never printed. The database URL uses Supabase's session pooler because GitHub-hosted runners do not have reliable IPv6 connectivity.

A missing Delivery is treated by the worker as already handled and returns 2xx, so QStash messages still in flight during a reset are harmless. Ingest enforces the storage cap synchronously, so a missed run cannot let storage grow without bound. GitHub schedules are best-effort and may be delayed; scheduled workflows on public repositories are disabled after 60 days of repository inactivity. A missed run means the demo drifts, not data loss.

**Considered Options**: a Render cron job (consumes instance hours and requires a paid cron service); a QStash schedule (consumes the 10-schedule and message budget and needs an awake HTTP endpoint); Supabase `pg_cron` (duplicates the seed logic in SQL and needs extensions for Redis cleanup); an API route triggered by an external pinger (still needs a scheduler and wakes Render).

**Consequences**: The repository must expose one runnable maintenance entry point used by both local development and CI. The workflow holds direct database and Redis credentials, so workflow permissions, secret hygiene, and branch protection matter. The Demo reset is destructive by design but strictly scoped to the Demo workspace. The global prune is not scoped, so the script must use batched deletes, a dry-run mode, and a summary log.
