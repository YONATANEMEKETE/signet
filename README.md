# Signet

Signet is outbound webhook infrastructure. A **Workspace** submits **Events**; Signet delivers each one to the Workspace's subscribed **Endpoints** and records every **Attempt**.

This repository is the monorepo for the Signet API, dashboard, demo, landing site, internal packages, and public SDK.

## Stack

- **Monorepo:** Nx + Bun workspaces, TypeScript strict
- **API:** NestJS (Express), Zod-first validation, Drizzle + postgres.js, Better Auth
- **Dashboard:** Next.js 16 App Router (PPR / Cache Components) on Vercel
- **Landing:** Astro static site on Cloudflare Workers static assets
- **Data and queue:** Supabase Postgres, Upstash Redis + QStash
- **Tooling:** oxlint (+ `@nx/oxlint` module boundaries), oxfmt, Vitest, Playwright, Changesets

Full choices and hosting topology: [TECH-STACK.md](./TECH-STACK.md). Domain vocabulary: [GLOSSARY.md](./GLOSSARY.md). Decisions: [docs/adr/](./docs/adr/).

## Repository layout

```text
apps/
  api/        NestJS API, delivery worker, maintenance entry point
  app/        Next.js dashboard + demo
  landing/    Astro landing site
packages/
  api-client/ dashboard-internal API client
  config/     shared tsconfig and config
  i18n/       locale catalogs
  sdk/        public @signet/sdk
  ui/         design tokens, fonts, components
docs/         ADRs, API/screen contracts, agent docs
design/       DESIGN.md, fonts, .pen source
scripts/      repository tooling
```

Apps and packages are added milestone by milestone; see the [Repo setup epic](https://github.com/YONATANEMEKETE/signet/issues/10).

## Getting started

Prerequisites: [mise](https://mise.jdx.dev/) (installs Node 24, Bun, and gitleaks from `mise.toml`) and Docker (local Postgres + Redis, added with the API scaffold).

```sh
mise install
bun install
bun run check
```

`bun install` installs the Husky hooks. Only Bun is supported for installs; the root `preinstall` guard hard-fails npm/yarn/pnpm.

Hooks:

- `pre-commit`: lint-staged (oxlint + oxfmt on staged files), `.env*` staged-file block, gitleaks staged scan.
- `commit-msg`: commitlint (Conventional Commits).
- `pre-push`: Nx affected typecheck + tests.

Hooks are bypassable (`--no-verify`); CI is authoritative.

## Commands

| Command                     | What                                                  |
| --------------------------- | ----------------------------------------------------- |
| `bun run fmt`               | Format the repo with oxfmt                            |
| `bun run fmt:check`         | Check formatting                                      |
| `bun run lint`              | Lint with oxlint                                      |
| `bun run lint:fix`          | Lint and apply safe fixes                             |
| `bun run typecheck`         | Type-check with `tsc --noEmit`                        |
| `bun run check`             | Format check + lint + typecheck (grows with tests)    |
| `bun run check:staged-env`  | Block staged `.env*` files (`.env.example` excepted)  |
| `bun run check:tracked-env` | Block tracked `.env*` files (`.env.example` excepted) |

## Deploy targets

Day-one empty shells deploy automatically from `main` after CI:

- Landing: `signet.yonatanem.com` (Cloudflare Workers static assets)
- Dashboard: `app.signet.yonatanem.com` (Vercel Hobby)
- API: `api.signet.yonatanem.com` (Render free)

See [CONTRIBUTING.md](./CONTRIBUTING.md) for workflow, conventions, and the exact CI commands.

## License

[MIT](./LICENSE)
