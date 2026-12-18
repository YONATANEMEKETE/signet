# Next.js renders on Vercel; NestJS is the API and worker

Signet has three surfaces:

- `signet.yonatanem.com`: Astro static landing on Cloudflare Workers static assets.
- `app.signet.yonatanem.com`: Next.js 16 App Router dashboard on Vercel, with Partial Prerendering via Cache Components (ADR-0009).
- `api.signet.yonatanem.com`: NestJS on Render, serving the public API (`/v1`), dashboard API (`/dashboard`), Better Auth (`/auth`), and the QStash delivery worker (`/internal/qstash/deliver`).

Next.js never accesses Postgres. The NestJS API is the security boundary: `ApiKeyGuard` for `/v1`, `SessionGuard` for `/dashboard`, and `QstashSignatureGuard` for `/internal/qstash/*`. The dashboard's static shell is a neutral full-screen loader; the authenticated shell and session check render in a Suspense hole at request time. Better Auth cookies are shared on `.signet.yonatanem.com` so `proxy.ts` can perform the optimistic cookie-presence redirect and the dashboard server can forward the cookie to `/auth/get-session`; invalid sessions never render app chrome. `proxy.ts` does not call the API.

NestJS uses Express and mounts the official Better Auth handler; a custom `SessionGuard` reads the session. This avoids the community NestJS integration's beta Fastify support and keeps the guards explicit.

Only NestJS runs on Render, so the workspace uses one Render custom domain and one sleeping service. Cloudflare Workers static assets host the landing; Vercel hosts the dashboard CDN shell and request-time holes, so neither page surface consumes Render instance hours. QStash wakes the NestJS service for delivery attempts; the 15-minute QStash timeout covers Render's cold start, and Vercel's 300s Hobby function limit covers a server-side session/data fetch that hits Render's cold start.

**Considered Options**: Next.js as a full-stack app on Render (dashboard and API in one service, but no NestJS practice and two cold-start surfaces); Next.js on Cloudflare Workers via vinext/OpenNext for SSR (more runtime complexity and a 10ms CPU limit); two Render services with separate custom domains (exceeds the Hobby domain budget); paid Vercel Pro hosting (violates the $0 budget).

**Consequences**: The dashboard uses App Router request-time rendering and dynamic `[id]` detail routes; all links go through the locale-aware path helper. `proxy.ts` performs only an optimistic cookie-presence gate; Nest guards remain authoritative. The NestJS API must enable CORS with credentials for the `app.` origin, and Better Auth cookies are scoped to `.signet.yonatanem.com`. Landing and dashboard static shells never cold-start; the public API can take about a minute to wake on the free Render tier, which delays server-fetched dashboard holes and client API calls but not the static shell.
