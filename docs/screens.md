# Signet screen inventory

Status: settled for v1. This is the route map the design system is built against. Anything not listed here is not a v1 screen.

## Rules

- Landing is public; English is unprefixed (`/`), Amharic is `/am/...`.
- Dashboard and Demo are locale-prefixed: `/en/...` and `/am/...`; Next.js redirects `/` to `/en`.
- The dashboard is a Next.js App Router PPR app on Vercel. The static shell is a neutral full-screen loader with no app chrome; sidebar, header, and navigation render inside a Suspense hole only after session validation. Detail screens use dynamic `[id]` segments rendered at request time.
- Signed-out or expired sessions reach only `/sign-in`; every other dashboard route redirects there with `returnTo` after session validation.
- One Workspace per User, created on first sign-in. There is no workspace creation, selection, or onboarding screen.
- Demo is read-only except Replay, lives under `/demo`, and requires sign-in so Replay can be limited per session.
- Destructive or quota-consuming actions use dialogs. Everything else is a page or an inline state.
- Read-only mode hides actions; it does not render disabled buttons.

## Landing (Astro static on Workers, public)

| Route        | Screen     | Purpose                                                                    |
| ------------ | ---------- | -------------------------------------------------------------------------- |
| `/`          | Home       | Positioning, how it works, code sample, Free limits, FAQ, CTA              |
| `/docs`      | Quickstart | One bilingual guide: send an Event, verify a signature, understand retries |
| `/changelog` | Changelog  | Released versions, newest first. v1.0.0 at launch                          |
| `/privacy`   | Privacy    | Data handling; linked from the GitHub OAuth app                            |
| `/terms`     | Terms      | Acceptable use                                                             |
| `*`          | 404        | Designed, links home                                                       |

`/changelog` is a content collection: one file per version per Locale, so v1.1 is a new entry, not a layout change. No RSS in v1.

## Dashboard (Next.js PPR on Vercel, authenticated)

| Route              | Screen          | Contents                                                                                  |
| ------------------ | --------------- | ----------------------------------------------------------------------------------------- |
| `/sign-in`         | Sign in         | GitHub OAuth; errors inline                                                               |
| `/`                | Overview        | Usage snapshot, recent Deliveries, getting-started checklist, Endpoint health             |
| `/endpoints`       | Endpoints       | List, status, verification badge, quota state                                             |
| `/endpoints/new`   | New Endpoint    | Full-page form; SSRF and validation errors inline                                         |
| `/endpoints/[id]`  | Endpoint detail | URL, subscriptions, secret reveal, verification, recent Deliveries, edit, disable, delete |
| `/events`          | Events          | List, filter by type                                                                      |
| `/events/[id]`     | Event detail    | Payload and fan-out Deliveries                                                            |
| `/deliveries`      | Deliveries      | Global list, filters by status, Endpoint, Event                                           |
| `/deliveries/[id]` | Delivery detail | Attempt timeline, request and response, Replay                                            |
| `/usage`           | Usage           | Deliveries, Attempts, storage, retention                                                  |
| `/api-key`         | API key         | Generate, reveal once, regenerate, last used                                              |
| `/settings`        | Settings        | Workspace name, account, sign out                                                         |
| `*`                | 404             | In-shell, not the host's default                                                          |

Navigation: Overview, Endpoints, Events, Deliveries, Usage, API key. Settings lives in the account menu.

## Demo (Next.js PPR on Vercel, read-only)

| Route                                        | Screen                                                                       |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| `/demo`                                      | Seven scenario cards; each explains what it proves and links to its Delivery |
| `/demo/deliveries` + `/demo/deliveries/[id]` | Shared list and detail templates                                             |
| `/demo/endpoints` + `/demo/endpoints/[id]`   | Includes disabled and unverified states                                      |
| `/demo/events/[id]`                          | Payload behind a scenario                                                    |

Demo has its own shell: Scenarios, Deliveries, Endpoints, plus Exit demo. No Usage, API key, or Settings. A persistent banner names the Demo workspace and offers Replay.

## API reference (NestJS, undesigned)

`GET /docs` and `GET /openapi.json` on the API host. Default Scalar or Swagger UI, English only. Linked from the landing Quickstart; it does not use the Signet design system in v1.

## States

Cross-cutting:

- Session check: neutral full-screen loader (no app chrome), then render the app shell or redirect.
- API asleep: persistent banner, “Waking the API, up to a minute,” with Retry; auto-retry once.
- Session expired: `401` redirects to sign-in with `returnTo`.
- `5xx`: inline error with Retry; keep stale data visible.
- Not found: in-shell 404 for unknown IDs.
- Loading: layout-matched skeletons for lists and detail headers; no full-page spinners.

Per screen:

- **Overview**: new Workspace checklist (key, Endpoint, verification); no recent Deliveries (“Nothing sent yet” plus code); quota warning.
- **Endpoints**: empty; 3 of 3 (New disabled with reason); auto-disabled banner.
- **Endpoint detail**: pending verification; verified; verification failed; manually disabled; auto-disabled with Re-enable; delete confirmation.
- **Events**: empty; filtered empty.
- **Event detail**: zero Deliveries (“matched no Endpoints”).
- **Deliveries**: empty; filtered empty; five status filters.
- **Delivery detail**: pending, in_progress, succeeded, failed, dead_letter. Replay only when terminal. Attempt rows expand to request and response.
- **Usage**: normal; at 80% warning; at limit.
- **API key**: no key; active but hidden (prefix and last used); revealed once; regenerating.
- **Settings**: saved, validation error, save error.
- **Sign-in**: default, OAuth denied, state mismatch, API asleep.
- **Demo**: read-only banner; Replay allowed; cooldown after a 429.

## Dialogs

| Dialog             | Trigger                        | Confirmation                          |
| ------------------ | ------------------------------ | ------------------------------------- |
| Replay             | Delivery detail, terminal only | Explains a new Delivery and quota use |
| Regenerate API key | API key screen                 | Old key stops working immediately     |
| Delete Endpoint    | Endpoint detail                | Delivery history is kept              |
| Enable Endpoint    | Auto-disabled banner           | No backlog is delivered               |

## Out of scope

Pricing, billing, teams, profile, notifications, search, status page, blog, full docs site, onboarding wizard, workspace creation, changelog inside the dashboard.
