# Signet — Tech Stack

**Status:** Settled 2026-12-11 (grilling rounds 1–3); dashboard and landing
hosting revised 2026-12-18 (ADR-0009). This file is the single
record of every tool and technology Signet uses in development, CI/CD, and
production. Domain decisions live in the ADRs (`docs/adr/`, ADR-0001–0009
locked); this file records _what_ implements them. If a choice here changes,
record the change as a new ADR (0010+) and update this file in the same commit.

**Budget constraint:** ~$0/month free tiers are a hard v1 constraint
(ADR-0002/0004/0005). Exact patch versions of Bun, Node, Nx, and frameworks
are pinned at scaffold time from then-current releases — this file pins
majors/choices, the lockfile pins everything else.

## 1. Surfaces & hosting topology

| Surface                                                    | Stack                                           | Host                                       | Public origin              |
| ---------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------ | -------------------------- |
| Landing (`/`, `/docs`, `/changelog`, `/privacy`, `/terms`) | Astro (static)                                  | Cloudflare Workers (static assets)         | `signet.yonatanem.com`     |
| Dashboard + Demo (authenticated)                           | Next.js 16 App Router, PPR via Cache Components | Vercel (Hobby)                             | `app.signet.yonatanem.com` |
| Public API, dashboard API, auth, delivery worker           | NestJS (Express)                                | Render free web service (sleeps when idle) | `api.signet.yonatanem.com` |
| Postgres                                                   | Supabase (managed Postgres only)                | Supabase free project                      | —                          |
| Queue (delivery attempts)                                  | Upstash QStash                                  | Upstash                                    | —                          |
| Coordination (locks, rate limits, usage counters)          | Upstash Redis                                   | Upstash                                    | —                          |
| Nightly maintenance                                        | GitHub Actions scheduled workflow               | GitHub Actions                             | —                          |

Source: ADR-0004 (topology), ADR-0009 (dashboard PPR on Vercel, landing on
Workers static assets), ADR-0002 (QStash/Redis), ADR-0003 (Supabase), ADR-0007
(nightly maintenance). Landing and dashboard static shells never cold-start;
the API may take ~1 minute to wake on the Render free tier (QStash's
15-minute timeout covers this, ADR-0002). Server-fetched dashboard holes wait
on that wake inside the static shell.

## 2. Language & runtime

| Concern                  | Choice                                                         | Notes                                                                                  |
| ------------------------ | -------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Language                 | TypeScript, `strict` (+ `noUncheckedIndexedAccess`) everywhere | Shared base config in `packages/config`; `tsc --noEmit` is the authoritative type gate |
| Dev / CI runtime         | Bun                                                            | Package manager + script runner + local TS execution                                   |
| Production runtime (API) | **Bun** (default), Node 24 LTS (fallback)                      | Spike-gated — see §19                                                                  |
| Node                     | Pinned secondary runtime                                       | Required by the Nx CLI and the Bun-prod fallback                                       |
| Module system            | ESM-first packages; per-app transpilation by framework tooling | Nest built to `dist/` and run with Bun                                                 |

## 3. Monorepo & package management

| Concern               | Choice                                                                                                                           | Notes                                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo orchestrator | Nx (project graph, task pipeline, module boundaries)                                                                             | **No Nx Cloud, no Nx generators** — apps scaffolded by native CLIs, then integrated                                                                   |
| Package manager       | Bun (lockfile committed)                                                                                                         | `packageManager` field pins the Bun version                                                                                                           |
| Nx caching            | Local cache + GitHub Actions cache                                                                                               | No remote cache on the $0 budget                                                                                                                      |
| CI targeting          | Nx affected (PRs), all projects (`main`)                                                                                         | `nx run-many` / `nx affected`                                                                                                                         |
| Layout                | `apps/landing`, `apps/app`, `apps/api`; `packages/i18n`, `packages/ui`, `packages/config`, `packages/api-client`, `packages/sdk` | DB code only in `apps/api` (only Nest touches Postgres). `packages/api-client` (dashboard-internal) is distinct from the public SDK in `packages/sdk` |

## 4. Frontend — landing (Astro)

- Astro static site on Cloudflare Workers static assets: `/`, `/docs`,
  `/changelog` (content collection, one file per version per locale),
  `/privacy`, `/terms`. No SSR adapter, no `run_worker_first`; asset requests
  never invoke Worker code.
- Locales: English at `/`, Amharic at `/am/`, `hreflang` + `x-default`.
- Consumes design tokens/utilities from `packages/ui`; no React components
  unless an interactive island is ever needed.

## 5. Frontend — dashboard (Next.js 16 App Router on Vercel)

- **Next.js 16 (≥ 16.3) App Router on Vercel Hobby**, Partial Prerendering via
  Cache Components: `cacheComponents: true` + `partialPrefetching: true`.
  Node.js runtime only — no `runtime` segment export (Cache Components rejects
  it). The static shell is a neutral full-screen loader with no sidebar,
  header, nav, or data, served from Vercel's CDN for fast TTFB.
- **Auth-gated app shell:** inside a Suspense hole, the dashboard forwards the
  session cookie to `GET /auth/get-session` on the Nest API (`maxDuration` set
  to cover Render's ~1-minute cold wake). Valid sessions render the app shell
  (sidebar, header, nav) at request time; missing/invalid/expired sessions
  redirect to `/sign-in?returnTo=`. Layout persistence means client-side
  navigation does not remount the shell. Nest's `SessionGuard` remains the
  security boundary.
- **`proxy.ts`:** optimistic cookie-presence only (no API call) — missing
  session cookie redirects to `/sign-in?returnTo=`; matcher excludes
  `/sign-in` and `_next/*`. Requires Better Auth cross-subdomain cookies on
  `.signet.yonatanem.com` (`advanced.crossSubDomainCookies`) and matching
  `trustedOrigins`/CORS (ADR-0003/0004/0009).
- **Routing:** `[locale]` (`en`/`am`) is primed with `generateStaticParams`;
  detail views are dynamic `[id]` segments rendered at request time with
  `params` read inside Suspense (`/endpoints/[id]`, `/events/[id]`,
  `/deliveries/[id]`, Demo equivalents). `/` → `/en` is a Next.js redirect.
- **Data fetching split:** **TanStack Query** (client) for mutable or
  user-specific data needing invalidation (API-asleep, stale-while-revalidate,
  retry behavior per screens.md state inventory); **request-time RSC holes**
  for stable session-scoped data (no `use cache`; `router.refresh()` after
  mutations if needed); **`use cache` + `cacheLife` TTL** only for shared,
  non-user-specific data from a session-less source (e.g. public read-only
  Demo endpoint; no `cookies()`/`headers()` inside; `cacheTag` deferred).
- **Better Auth client** for GitHub OAuth sign-in; the Nest API remains the
  security boundary (ADR-0003/0004).
- Typed API access via `packages/api-client`: `openapi-fetch` with types
  generated from the Nest OpenAPI spec, regenerated in CI with drift check.
  `docs/api.md` is the human contract the spec must match.
- Forms library: **deferred** — chosen at the first form slice.

## 6. Styling & components (`packages/ui`)

| Concern          | Choice                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------- |
| CSS framework    | Tailwind CSS v4 (CSS-first `@theme`, fed by DESIGN.md CSS variables)                          |
| Components       | shadcn/ui pattern — Radix-based primitives as owned code in `packages/ui`                     |
| Icons            | Lucide                                                                                        |
| Elevation/radius | DESIGN.md rules only: 1px `$line` + tint step, sharp radius lane `0/2/4/8/16/999`, no shadows |
| Fonts            | **Self-hosted, no Google Fonts runtime calls** (see below)                                    |

Fonts (per `design/DESIGN.md` §3): DM Sans, DM Mono, Rubik Mono One via
Fontsource packages; Habesha Serif (Ge'ez display) and Weldba/Waldba
Wookianos (Ge'ez UI) subset to woff2 with `unicode-range` splitting from the
TTFs in `design/`, so mixed Latin/Ge'ez lines fall back per-script inside
`packages/ui` for both Astro and Next.

## 7. Backend API (NestJS)

| Concern    | Choice                                                                                                                                   | Notes                                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Framework  | NestJS on **Express** (not Fastify)                                                                                                      | ADR-0004                                                                                                       |
| Validation | **Zod-first** via `nestjs-zod`                                                                                                           | Schemas are the single source for validation + OpenAPI; strict objects give api.md's "unknown fields rejected" |
| API docs   | **Scalar** UI at `GET /docs`, spec at `GET /openapi.json`                                                                                | English-only (screens.md); not re-skinned in v1                                                                |
| AuthN/Z    | Better Auth handler mounted by Nest; `ApiKeyGuard` (`/v1`), `SessionGuard` (`/dashboard`), `QstashSignatureGuard` (`/internal/qstash/*`) | ADR-0004                                                                                                       |
| Logging    | Pino (structured JSON, request-id correlated)                                                                                            | No Sentry initially (see §17)                                                                                  |
| Health     | `/health`, `/ready` endpoints                                                                                                            | Real from day one (deployed empty shell)                                                                       |

## 8. Auth, data & delivery infrastructure

| Concern          | Choice                                                                                                                                                                            | Notes                                                                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication   | Better Auth + Drizzle adapter, GitHub OAuth only                                                                                                                                  | ADR-0003; email/password and Supabase Auth are not used; session cookie scoped to `.signet.yonatanem.com` for the dashboard gate (ADR-0009) |
| Database         | Postgres via Supabase                                                                                                                                                             | Session pooler URL for GitHub Actions (ADR-0007)                                                                                            |
| ORM / migrations | Drizzle ORM + Drizzle Kit; migrations committed in `apps/api`                                                                                                                     | CI drift check: `drizzle-kit generate` must produce no diff                                                                                 |
| DB driver        | postgres.js                                                                                                                                                                       | Bun-friendly, ESM                                                                                                                           |
| Queue            | Upstash QStash — each attempt = one message with only Delivery ID + attempt number; 1,000 msgs/day free budget (ADR-0002/0005)                                                    |                                                                                                                                             |
| Coordination     | Upstash Redis — per-Workspace/per-Endpoint rate limits, per-Delivery locks, daily usage counters                                                                                  | Postgres stays source of truth; idempotency claims in Postgres, never Redis                                                                 |
| SSRF policy      | Per-attempt DNS resolution + IP pinning, no redirects, metadata/private ranges blocked (`ALLOW_PRIVATE_ENDPOINTS` test-only)                                                      | ADR-0006                                                                                                                                    |
| Maintenance      | One runnable entry point in `apps/api` (Bun-run TS), shared by local dev and the nightly workflow: retention prune, storage-cap reconcile, Demo reset via idempotent `seedDemo()` | ADR-0007                                                                                                                                    |

**Public TypeScript SDK (`packages/sdk`, published as `@signet/sdk`):** part
of v1 per `docs/api.md` §SDK — a thin typed `fetch` wrapper with no runtime
dependencies (`new Signet({ apiKey, locale })`; `events.send/list`,
`endpoints.create`, `deliveries.replay`, `usage.get`; errors expose
`code`/`message`/`requestId`/`details`). Signature verification is a separate
entry point, `@signet/sdk/webhooks` (`verifySignature` via Web Crypto —
Node, Bun, Deno, Cloudflare Workers), so server code never imports the
client. SDK types generate from the Nest OpenAPI spec so the contract cannot
drift (api.md §OpenAPI). Published name decided 2026-12-11: **`@signet/sdk`**
(primary; npm registry check shows no package under this name — the `@signet`
scope/org is to be reserved and ownership verified when publish credentials
are set up). Fallback is **`signet-webhooks`** (unscoped) only if `@signet/sdk`
proves unavailable at that point. Versioning/publishing: Changesets,
SDK-only (§17).

## 9. Internationalization (`packages/i18n`)

- Locales `en` (default, source of truth) and `am`; one typed catalog per
  surface (landing, dashboard, API prose). Key-parity enforced at compile
  time and in CI (ADR-0008).
- Dashboard locale = URL prefix (remembered in `localStorage`); API locale =
  `Accept-Language` parsing; only human-readable prose is localized —
  `error.code`, IDs, statuses, and payloads never change with locale.
- Dates/numbers via `Intl` (Gregorian calendar, Amharic month names).

## 10. Local development

| Concern            | Choice                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Version management | **mise** (`mise.toml` pins Node, Bun, gitleaks) — standard setup locally **and** in CI (`mise` action), so versions match everywhere |
| Install guard      | Root `preinstall` script **hard-fails** non-Bun installs                                                                             |
| Local services     | Docker Compose for **Postgres + Redis only**; apps run on the host via Bun. QStash and GitHub OAuth stubbed locally                  |
| Editor             | `.editorconfig` + committed `.vscode/{extensions,settings}` (Nx Console, Oxc, Tailwind, Astro; oxfmt as formatter)                   |
| Devcontainer       | **None** day zero                                                                                                                    |

Environment variables: Zod-validated schema per app (`src/env.ts`), fail-fast
at boot; committed `.env.example` files with no real values; real secrets
only in Render / Cloudflare / Vercel / GitHub secret stores. No paid secrets manager
(Doppler/Infisical not adopted).

## 11. Code quality

| Concern           | Choice                                                                                                                                                                                                                                                                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linter            | **oxlint** + **`@nx/oxlint`** (root `.oxlintrc.json`; cached Nx lint targets)                                                                                                                                                                                                                                                                                 |
| Formatter         | **oxfmt** (`--check` in CI)                                                                                                                                                                                                                                                                                                                                   |
| Type checking     | `tsc --noEmit`, strict, via shared base config; the authoritative gate                                                                                                                                                                                                                                                                                        |
| Module boundaries | Nx tags + **`@nx/enforce-module-boundaries`** via the `@nx/oxlint` boundaries plugin (no ESLint): apps may not import other apps; DB access only via `apps/api`; frontend projects may not import DB/Nest packages. The Oxlint JS-plugin bridge is experimental; fallback is Nx Conformance, not ESLint. `@nx/dependency-checks` is unavailable under Oxlint. |
| ESLint/Prettier   | Not adopted; boundaries run through `@nx/oxlint`                                                                                                                                                                                                                                                                                                              |

## 12. Git workflow & hooks

- **Conventional Commits**, enforced by commitlint. Every commit lands on
  `main` individually, so each commit must be conventional and clean.
- Branches: short-lived `feat/…`, `fix/…`, `chore/…`.
- Merge method: **rebase merge only** (linear history, no merge/squash commits).
- **Husky** hooks (installed via root `prepare` on `bun install`):
  - `pre-commit`: lint-staged (oxfmt + oxlint on staged files), gitleaks
    staged-secrets scan, staged `.env*` block.
  - `commit-msg`: commitlint.
  - `pre-push`: Nx affected typecheck + tests.
  - CI repeats all checks — hooks are bypassable (`--no-verify`), CI is authoritative.
- `main` branch ruleset: PR required (0 approvals, solo), required CI checks,
  no force-push, auto-delete head branches.
- `CODEOWNERS`: repo owner for all paths, including `.github/workflows/`.

## 13. CI/CD & deployment

**CI (GitHub Actions, required checks):** oxfmt `--check` → oxlint →
typecheck → Vitest → builds (Nx affected on PRs, all on `main`) → security
job (§14) → Playwright smoke. Nx/GitHub Actions cache for build outputs.

**Nightly maintenance (GitHub Actions, ADR-0007):** 03:00 UTC schedule +
`workflow_dispatch`; `contents: read` permissions, concurrency group,
10-minute timeout; runs the `apps/api` maintenance entry point against
`DATABASE_URL` (session pooler), `REDIS_URL`, `DEMO_WORKSPACE_ID` secrets.

**Deployment (day one, empty shells):**

| Target                                       | Mechanism                                                                                                    |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Landing → Cloudflare Workers (static assets) | GitHub Actions via Wrangler on merge to `main`; production only, no PR previews                              |
| Dashboard → Vercel (Hobby)                   | GitHub Actions via Vercel CLI on merge to `main` with `VERCEL_TOKEN` secret; production only, no PR previews |
| API → Render                                 | Committed `render.yaml` Blueprint, auto-deploy on `main` only; no PR previews (single free service)          |
| DB migrations                                | Run from the deploy job against Supabase session pooler **before** the Render deploy triggers                |

Deploys run only on `main` after required CI checks; v1 has no PR preview
deployments or staging environment.

## 14. Security gates

| Gate                       | Tooling                                                                                                                       | Failure policy                                                |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Dependency vulnerabilities | `bun audit` in CI (OSV-Scanner fallback if Bun's audit proves incomplete on transitive coverage)                              | **Fail on high/critical** (direct + transitive); medium warns |
| Dependency updates         | Renovate (committed config; weekly grouped PRs; Bun/Nx managers; no automerge initially)                                      | —                                                             |
| Secrets in code            | gitleaks (CI + pre-commit), `.env*` gitignored + staged-block + CI tracked-file check, GitHub secret-scanning push protection | Fail                                                          |
| Code scanning              | CodeQL on PRs + weekly                                                                                                        | Fail on findings per default setup                            |
| Env files                  | `.env*` blocked at gitignore, hook, and CI layers (`.env.example` excepted)                                                   | Fail                                                          |

## 15. Testing

| Layer            | Tooling                                          | Notes                                                                      |
| ---------------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| Unit / component | Vitest (all apps/packages)                       | Node env for API/i18n; DOM env for UI/dashboard components                 |
| API integration  | Testcontainers — real ephemeral Postgres + Redis | Critical paths: idempotency atomicity, quotas, SSRF policy (ADR-0006)      |
| E2E smoke        | Playwright                                       | Empty shells and deployed day-one builds; browser coverage grows per slice |
| Coverage         | Reported, **no % gate day zero**                 | Revisit after the first vertical slice                                     |

## 16. Observability

- Pino structured JSON logs in NestJS, correlated by request ID
  (`X-Request-Id` per `docs/api.md`); Render/Cloudflare/Vercel native logs
  (Vercel Hobby retains 1 hour).
- `/health` + `/ready` on the API.
- Dashboard: error boundaries + console capture + Vercel runtime logs (screens.md states).
- **No Sentry/error tracker initially** — free-tier limits and Event payloads
  are customer data; revisit later behind an env flag with payload scrubbing.

## 17. Releases & documentation

- Product releases: manual semver tags (`vX.Y.Z`) + GitHub Releases; landing
  `/changelog` authored as content-collection files per release (screens.md).
- SDK releases — **Changesets, for `@signet/sdk` only** (decided 2026-12-11):
  `@changesets/cli` + `changesets/action` in GitHub Actions. PRs that change
  `packages/sdk` include a changeset entry; merging the generated Version
  Packages PR publishes `@signet/sdk` to npm (trusted publishing/OIDC
  preferred) and writes `packages/sdk/CHANGELOG.md`. All internal packages
  and apps are `private: true` and are never versioned or published by
  Changesets. SDK cadence is independent of product `vX.Y.Z` tags; SDK
  releases are noted on the landing changelog when user-relevant.
- Repo docs shipped with the scaffold: `README.md` (setup, deploy, ADR/
  glossary links), `CONTRIBUTING.md` (conventions + the exact commands CI
  runs), `SECURITY.md` (disclosure contact).
- Branch ruleset applied via `gh` at setup and documented in CONTRIBUTING
  (rulesets cannot live in-repo).

## 18. External services inventory

| Service            | Used for                                                                  | Tier constraint                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub             | Repo, Actions CI + nightly + prod deploys, CodeQL, Renovate, Releases     | Public repo assumed (ADR-0007 premise; free Actions/CodeQL)                                                                             |
| Cloudflare Workers | Landing static assets hosting                                             | Free; static asset requests free and unlimited; no Worker script invoked                                                                |
| Vercel             | Dashboard Next.js 16 PPR hosting (CDN shell + request-time holes)         | Hobby free (personal hobby project); 300s max function duration; 1M function invocations/mo, 4 CPU-hrs active, 100 GB transfer, 1h logs |
| Render             | NestJS API + worker (single service, sleeps)                              | Free; ~1 min cold wake covered by QStash timeout                                                                                        |
| Supabase           | Managed Postgres only (no Supabase Auth)                                  | Free; nightly maintenance connection prevents pausing                                                                                   |
| Upstash            | QStash (1,000 msgs/day, 7-day max delay, 1 MB msgs) + Redis               | Free                                                                                                                                    |
| npm registry       | `@signet/sdk` publishing via Changesets (fallback name `signet-webhooks`) | Free; scope ownership verified at publish setup (§8)                                                                                    |

## 19. Spike gates & fallbacks (decided, not assumptions)

1. **Bun in production:** before the first real feature deploy, prove on Bun:
   Better Auth handler mount, Drizzle + postgres.js connection/shape, QStash
   signature verification, SSRF DNS-pinned outbound fetch, Pino logging,
   Nest guards, SDK `verifySignature` (Web Crypto) under Bun and Node. Any failure ⇒ Render runs Node 24 LTS; Bun stays package
   manager + dev/CI runtime. Outcome recorded as an ADR note.
2. **Dependency audit:** if `bun audit` misses transitive advisories during
   scaffold verification, CI switches to OSV-Scanner — same high/critical
   gate, different scanner.
3. **Dashboard PPR on Vercel:** at scaffold, prove cross-subdomain Better
   Auth cookie accepted on the `app.` origin, proxy cookie-presence redirect,
   Suspense auth hole redirecting forged/expired sessions before app chrome
   renders, `use cache` TTL on a session-less Demo source, and an explicit
   `maxDuration` on a server-fetched hole surviving Render's cold wake.
   Failure reopens ADR-0009.

## 20. Explicitly not adopted (day zero)

Nx Cloud · Nx generators · ESLint/Prettier (module boundaries use `@nx/oxlint`, §11) · Sentry ·
Changesets for internal packages (SDK-only adoption, §17) · coverage % gate ·
Doppler/Infisical · devcontainer · Google Fonts runtime requests ·
Supabase Auth · Fastify · paid always-on hosting ·
PR preview deployments / staging · Vercel Pro.

**Deferred decisions:** dashboard forms library (first form slice) ·
error-tracking choice · coverage thresholds ·
logo/favicon/OG assets and any dark-mode variant (`design/DESIGN.md` §8–9).

## 21. Assumptions on record

- Public GitHub repository (per ADR-0007); if the repo goes private,
  Actions minutes, CodeQL, and Renovate economics must be revisited.
- Vercel runs on the free Hobby plan for this personal hobby project; if that
  stops fitting, revisit ADR-0009 rather than upgrading.
- Free-tier limits in §18 remain binding for v1 (ADR-0005 plan limits are
  product behavior, not just infra).
- Exact versions pinned at scaffold time (Next.js must be ≥ 16.3 for
  `partialPrefetching`); this file is updated in the same commit whenever any
  choice above changes.
