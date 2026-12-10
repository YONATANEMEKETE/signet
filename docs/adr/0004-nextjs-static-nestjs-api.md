# Next.js is a static client; NestJS is the API and worker

Signet has three surfaces:

- `signet.yonatanem.com`: Astro landing on Cloudflare Pages.
- `app.signet.yonatanem.com`: Next.js static export on Cloudflare Pages.
- `api.signet.yonatanem.com`: NestJS on Render, serving the public API (`/v1`), dashboard API (`/dashboard`), Better Auth (`/auth`), and the QStash delivery worker (`/internal/qstash/deliver`).

Next.js has no server runtime and no database access. Detail views read query parameters client-side, for example `/en/deliveries?id=...`, so the static route stays static. A `[locale]` segment (`en`, `am`) is statically generated with `generateStaticParams`, so localization adds no server runtime. The API is the security boundary: `ApiKeyGuard` for `/v1`, `SessionGuard` for `/dashboard`, and `QstashSignatureGuard` for `/internal/qstash/*`.

NestJS uses Express and mounts the official Better Auth handler; a custom `SessionGuard` reads the session. This avoids the community NestJS integration's beta Fastify support and keeps the guards explicit.

Only NestJS runs on Render, so the workspace uses one Render custom domain and one sleeping service. Cloudflare Pages hosts the landing and dashboard, which stay always-on and consume no Render instance hours. QStash wakes the NestJS service for delivery attempts; the 15-minute QStash timeout covers Render's cold start.

**Considered Options**: Next.js as a full-stack app on Render (dashboard and API in one service, but no NestJS practice and two cold-start surfaces); Next.js on Cloudflare Workers via vinext/OpenNext for SSR and dynamic routes (more runtime complexity and a 10ms CPU limit); two Render services with separate custom domains (exceeds the Hobby domain budget).

**Consequences**: The dashboard is a client-side SPA with locale-prefixed, query-param detail routes, and every internal link must carry the prefix. Server Components, Server Actions, request-time dynamic routes, and Next.js middleware are unavailable. The NestJS API must enable CORS with credentials for the `app.` origin, and Better Auth cookies are scoped to `api.`. The landing and dashboard never cold-start; the public API can take about a minute to wake on the free Render tier.
