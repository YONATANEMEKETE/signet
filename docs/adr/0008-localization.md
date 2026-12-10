# English and Amharic are first-class locales

Signet ships in English (`en`, default and fallback) and Amharic (`am`). Localization covers the landing, the dashboard, and the human-readable text in API responses. Machine-readable values never change with locale.

**Locale selection** is per surface and never an account setting, so it works with static hosting and adds no schema:

- Landing: English at `/`, Amharic at `/am/`, with `hreflang` alternates and `x-default` pointing at English.
- Dashboard: always prefixed, `/en/...` and `/am/...`. A Cloudflare `_redirects` file sends `/` to `/en`. The locale toggle rewrites the prefix and remembers the choice in `localStorage`; a direct URL wins.
- API: the `Accept-Language` header, parsed with q-values. `am` and `am-ET` map to `am`; `en` and `en-*` map to `en`; no header, `*`, or no match maps to `en`. No geo-IP guessing.
- Dashboard requests to `/dashboard` send the active UI locale so error messages match the screen.

**What is localized**: `error.message`, `details[].message`, and any other prose Signet authors. Every response sets `Content-Language`; errors set `Vary: Accept-Language`.

**What is not localized**: `error.code`, field names, IDs, statuses, `type`, `endpoint_url`, user data, and Delivery payloads. These are wire contract, not UI.

**Storage stays language-neutral.** An Attempt stores a stable `error_code` and an English `error_message` for logs and debugging. The dashboard renders the localized sentence from the code. The API never persists a translated string.

**Catalogs**: one typed catalog per surface in `packages/i18n`, with `en` as the source of truth and `am` checked against it at compile time and in CI. The API exception filter is the only place that resolves API messages. Dates and numbers use `Intl`; both locales use the Gregorian calendar with Amharic month names. The Ethiopian calendar is out of scope.

Core domain nouns stay in Latin script inside Amharic prose (Workspace, Endpoint, Event, Delivery, Attempt), matching the API and the dashboard. Amharic copy is drafted by the agent and reviewed by the user, a native speaker, before launch.

**Considered Options**: a server-side locale on the User row (needs a schema change, a session lookup, and defeats static export); a `?lang=` query parameter (ugly links, no clean `hreflang`); locale-by-subdomain (more DNS and certificates for two languages); IP-based language detection (wrong for travelers and VPNs); translating stored Attempt messages (drifts, breaks logs, and mixes presentation into data).

**Consequences**: every user-facing string goes through a catalog; a key-parity test fails CI when `am` is missing a key. The dashboard gets a `[locale]` segment with `generateStaticParams` and still uses `output: 'export'`; all internal links go through a locale-aware path helper. The design system must ship an Ethiopic face (Noto Sans Ethiopic or equivalent) with taller line-height than the Latin body face. Both languages are left-to-right, so v1 has no RTL work. Additional locales, RTL, the Ethiopian calendar, localized webhook payloads, and localized OpenAPI descriptions are deferred.
