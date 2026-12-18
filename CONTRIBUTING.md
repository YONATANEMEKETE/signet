# Contributing

## Setup

```sh
mise install
bun install
bun run check
```

- Use Bun for installs (`bun install`); the root `preinstall` guard rejects npm/yarn/pnpm.
- Node 24 LTS, Bun, and gitleaks are pinned in `mise.toml`; Husky hooks run through `mise exec` so they use those versions.
- `bun install` installs the Git hooks via the root `prepare` script.

## Issues, specs, and the board

- **Issues** live in GitHub Issues. Create them with `gh issue create` or the issue templates.
- **Specs and wayfinding maps** live in the repo under `.scratch/<feature-slug>/`, never as per-ticket markdown files.
- Triage uses the five GitHub labels in [docs/agents/triage-labels.md](./docs/agents/triage-labels.md), plus `type:*` and `area:*`.
- Status is tracked on the [Signet project board](https://github.com/users/YONATANEMEKETE/projects/2).
- PRs close issues with `Closes #<number>`.

## Branches and commits

- Short-lived branches: `feat/…`, `fix/…`, `chore/…`.
- **Conventional Commits** are enforced by commitlint (`header-max-length` 100).
- Every commit on `main` must be conventional and clean; `main` is rebase-merge only with linear history.

## Checks

Hooks run locally, but CI repeats every check:

| Check      | Command                     |
| ---------- | --------------------------- |
| Formatting | `bun run fmt:check`         |
| Lint       | `bun run lint`              |
| Typecheck  | `bun run typecheck`         |
| Env files  | `bun run check:tracked-env` |

Tests, builds, and the security jobs are added with the app scaffolds. Run `bun run check` before opening a PR.

## Pull requests

- Open a PR against `main`; PRs are required, with 0 approvals (solo project) and required CI checks.
- Merge method is **rebase merge only**. Force-pushes and deletions on `main` are blocked; head branches auto-delete on merge.
- Use the PR template: what & why, linked issue/spec, verification, deploy impact.
- No PR previews or staging in v1; deploys run only from `main` after CI passes.

## Environment and secrets

- Only `.env.example` files are tracked; `.env` and `.env.*` are gitignored and blocked at pre-commit and in CI.
- Real secrets live only in Render / Cloudflare / Vercel / GitHub secret stores.
- Runtime env schemas are validated per app (`src/env.ts`) and fail fast at boot.

## Docs and decisions

- [TECH-STACK.md](./TECH-STACK.md) is the single record of tools and hosting; update it in the same commit as any choice change.
- Architecture decisions go in `docs/adr/` (see [docs/agents/domain.md](./docs/agents/domain.md)).
- Domain vocabulary is defined in [GLOSSARY.md](./GLOSSARY.md); use its terms in issues, specs, tests, and UI copy.
- Agent conventions live in [AGENTS.md](./AGENTS.md) and [docs/agents/](./docs/agents/).

## Security

Report vulnerabilities privately; see [SECURITY.md](./SECURITY.md). Never open a public issue for a security problem.
