# Signet public API

Status: proposed. This is the wire contract for `https://api.signet.yonatanem.com/v1`. It is the source of truth for the SDK and the integration tests. Anything not written here is not part of v1.

## Conventions

- Base URL: `https://api.signet.yonatanem.com/v1`.
- Authentication: `Authorization: Bearer sk_...`. One active API key per Workspace; the key is shown once and only its SHA-256 hash is stored.
- Content type: `application/json; charset=utf-8`.
- IDs are opaque and prefixed: `evt_`, `dlv_`, `ep_`, `req_`.
- Timestamps are RFC 3339 UTC with milliseconds, for example `2026-12-10T09:30:00.000Z`.
- Every response includes `X-Request-Id`; errors repeat it in the body.
- Localization: send `Accept-Language: en` or `am`. Human-readable text follows it; `code`, field names, IDs, statuses, and payloads never do. Every response sets `Content-Language`, and errors set `Vary: Accept-Language`. Unsupported languages fall back to `en`.
- Additive changes stay in `/v1`. Breaking changes become `/v2`. Deprecated fields are announced with `Deprecation` and `Sunset` headers.
- The public API is server-to-server. It does not use cookies or CORS. The dashboard API is a separate, session-authenticated surface.
- The API may be asleep. The first request after an idle period can take about a minute; clients should allow up to 120 seconds and retry safely with an `Idempotency-Key`.

## Authentication

```http
Authorization: Bearer sk_...
```

A missing, malformed, revoked, or unknown key returns `401 unauthorized`. A key is scoped to exactly one Workspace. Cross-Workspace resource IDs return `404`, never `403`, so the API does not reveal that a resource exists elsewhere. Never use an API key in a browser.

## Plan limits

V1 has one Plan, named Free. The limits are per Workspace:

- 3 Endpoints, regardless of status.
- 500 Deliveries per UTC day.
- 1,000 Attempts per UTC day, with a soft stop at 900 scheduled Attempts.
- 100 MB of Event storage.
- 30-day Event retention.
- 32 KB maximum Event payload.

A Delivery is one Event × one subscribed Endpoint. Replay counts as a new Delivery. Endpoint verification Deliveries count as normal Deliveries. See ADR-0005 for the eviction and quota rules. The QStash message budget is project-wide; during the beta, total capacity is shared across Workspaces even though the limits are expressed per Workspace.

## Errors

```json
{
  "error": {
    "code": "invalid_request",
    "message": "The request body is invalid.",
    "details": [{ "field": "type", "message": "Must match ^[a-z0-9]+(?:[._-][a-z0-9]+)*$." }],
    "request_id": "req_..."
  }
}
```

| Status | Code                      | Meaning                                                                              |
| ------ | ------------------------- | ------------------------------------------------------------------------------------ |
| 400    | `invalid_request`         | Malformed JSON, missing field, or invalid type.                                      |
| 401    | `unauthorized`            | Missing, malformed, revoked, or unknown API key.                                     |
| 403    | `forbidden`               | The key is valid but the action is not allowed for this Workspace.                   |
| 404    | `not_found`               | The resource does not exist or was evicted.                                          |
| 409    | `conflict`                | The resource is not in a state that allows the action.                               |
| 409    | `idempotency_conflict`    | The same `Idempotency-Key` was used with a different body.                           |
| 413    | `payload_too_large`       | The Event payload exceeds 32 KB.                                                     |
| 422    | `unprocessable`           | Valid JSON, but the request violates a product rule, such as a blocked Endpoint URL. |
| 429    | `rate_limited`            | Too many requests.                                                                   |
| 429    | `delivery_quota_exceeded` | The request would exceed 500 Deliveries today.                                       |
| 429    | `endpoint_quota_exceeded` | The Workspace already has 3 Endpoints.                                               |
| 429    | `storage_quota_exceeded`  | The request would exceed 100 MB and no Event can be evicted.                         |
| 500    | `internal_error`          | Unexpected failure. Retry with backoff.                                              |
| 503    | `unavailable`             | A dependency is unavailable. Retry with backoff.                                     |

A `422` includes field-level `details`. A `429 rate_limited` or `delivery_quota_exceeded` includes `Retry-After` in seconds; quota errors that require freeing capacity may omit it. All `5xx` responses are safe to retry; use `Idempotency-Key` for `POST /v1/events`.

Only prose follows `Accept-Language`. With `Accept-Language: am`, the same error reads:

```json
{
  "error": {
    "code": "invalid_request",
    "message": "የጥያቄው አካል ትክክል አይደለም።",
    "details": [{ "field": "type", "message": "ከ ^[a-z0-9]+(?:[._-][a-z0-9]+)*$ ጋር መዛመድ አለበት።" }],
    "request_id": "req_..."
  }
}
```

`code` and `field` stay in English so client logic never depends on the locale. The dashboard sends its active UI locale, so API messages match the screen.

## Idempotency

`POST /v1/events` accepts an optional `Idempotency-Key` header, 1–255 characters. The key is scoped to the Workspace and honored for 24 hours.

- Same key and same canonical body: return the original Event with `202` and `Idempotency-Replayed: true`.
- Same key and different body: `409 idempotency_conflict`.
- Concurrent requests with the same key are serialized; the second returns the original once the first commits.

Only accepted Events are replayed. A request that failed with a `4xx` can be retried with the same key. The key is stored durably in Postgres, not Redis. Reusing a key after 24 hours is treated as a new request. Canonicalization sorts object keys and removes insignificant whitespace, so key order and formatting do not trigger a conflict.

## Events

### Submit an Event

```http
POST /v1/events
Authorization: Bearer sk_...
Idempotency-Key: order-123
Content-Type: application/json
```

```json
{
  "type": "invoice.paid",
  "payload": {
    "invoice_id": "inv_123",
    "amount": 4200
  }
}
```

- `type` is required. It is 1–64 characters and matches `^[a-z0-9]+(?:[._-][a-z0-9]+)*$`. `endpoint.verification` is reserved for Signet. `*` is only a subscription value, never an Event type.
- `payload` is required and may be any JSON value. It is typically an object. Its UTF-8 serialization must not exceed 32 KB.
- Unknown fields are rejected so typos are caught.
- The Event is delivered to every `active` Endpoint subscribed to `type` or `*`. Pending and disabled Endpoints are skipped.
- An Event that matches no Endpoints is still stored with `delivery_count: 0` and counts against storage.
- If the Delivery quota would be exceeded, the API returns `429 delivery_quota_exceeded` and writes nothing.
- If the storage cap would be exceeded and no Event can be evicted, the API returns `429 storage_quota_exceeded` and writes nothing.

Response `202 Accepted`:

```json
{
  "id": "evt_...",
  "type": "invoice.paid",
  "created_at": "2026-12-10T09:30:00.000Z",
  "delivery_count": 2
}
```

`202` means the Event and its Deliveries are durably stored. Delivery is asynchronous; the first Attempt may begin after the response.

### List Events

```http
GET /v1/events?limit=20&cursor=...&type=invoice.paid
```

```json
{
  "data": [
    {
      "id": "evt_...",
      "type": "invoice.paid",
      "created_at": "2026-12-10T09:30:00.000Z",
      "delivery_count": 2
    }
  ],
  "has_more": true,
  "next_cursor": "eyJjcmVhdGVkX2F0IjoiLi4uIiwiaWQiOiJldnRfLi4uIn0"
}
```

The list is ordered by `created_at` descending, then `id` descending. `limit` defaults to 20 and is capped at 100. The cursor is opaque; pass `next_cursor` back unchanged. The payload is not included in list responses.

### Get an Event

```http
GET /v1/events/evt_...
```

```json
{
  "id": "evt_...",
  "type": "invoice.paid",
  "created_at": "2026-12-10T09:30:00.000Z",
  "payload": {
    "invoice_id": "inv_123",
    "amount": 4200
  },
  "deliveries": [
    {
      "id": "dlv_...",
      "endpoint_id": "ep_...",
      "endpoint_url": "https://receiver.example.com/hooks/orders",
      "status": "succeeded",
      "attempt_count": 1,
      "created_at": "2026-12-10T09:30:00.100Z",
      "completed_at": "2026-12-10T09:30:00.420Z"
    }
  ]
}
```

If the Event was evicted or has aged out of retention, the response is `404 not_found`.

## Delivery requests

Each Attempt is an HTTP `POST` to the Endpoint URL:

```http
POST /hooks/orders HTTP/1.1
Host: receiver.example.com
Content-Type: application/json; charset=utf-8
User-Agent: Signet/1.0 (+https://signet.yonatanem.com)
Signet-Delivery-Id: dlv_...
Signet-Event-Id: evt_...
Signet-Event-Type: invoice.paid
Signet-Timestamp: 1796895000
Signet-Signature: v1,<hex>
Signet-Attempt: 1

{"id":"evt_...","type":"invoice.paid","created_at":"2026-12-10T09:30:00.000Z","payload":{"invoice_id":"inv_123","amount":4200}}
```

- The body is the Event envelope: `{ id, type, created_at, payload }`. `id` is the Event ID and is stable across Attempts and Replays. Use it to deduplicate.
- `Signet-Delivery-Id` identifies this Delivery run. A Replay creates a new Delivery ID. `Signet-Attempt` starts at 1 and increments.
- The timeout is 10 seconds. Any `2xx` is success.
- Redirects are not followed. A `3xx` is a permanent failure.
- The signing secret is returned when the Endpoint is created and can be revealed in the dashboard, as `whsec_...`. The HMAC key is the 32 bytes decoded from the base64url text after the prefix. Sign the string `{deliveryId}.{timestamp}.{rawBody}` with HMAC-SHA256 and compare the hex digest with the value after `v1,`.
- Verify the raw request body before parsing JSON. Re-serializing the object will change the bytes.
- Reject timestamps more than 300 seconds from the Receiver's clock. Compare signatures in constant time.

The SDK exposes `verifySignature({ body, headers, secret, toleranceSeconds = 300 })`. It returns a promise and uses Web Crypto so it works in Node, Bun, Deno, and Cloudflare Workers.

## Endpoints

An Endpoint resource:

```json
{
  "id": "ep_...",
  "url": "https://receiver.example.com/hooks/orders",
  "description": "Production orders",
  "event_types": ["invoice.paid", "user.created"],
  "status": "active",
  "disabled_reason": null,
  "consecutive_failures": 0,
  "last_success_at": "2026-12-10T09:30:00.420Z",
  "last_failure_at": null,
  "created_at": "2026-12-09T12:00:00.000Z",
  "updated_at": "2026-12-09T12:00:00.000Z"
}
```

`status` is `pending_verification`, `active`, or `disabled`. `disabled_reason` is `manual`, `auto`, or `null`. An Endpoint is auto-disabled after 20 consecutive terminal Delivery failures. Re-enabling is manual and does not replay Events that arrived while it was disabled.

`event_types` is either `["*"]` or a list of exact Event types. `*` cannot be combined with other values. The list is deduplicated and capped at 100 entries.

### Create an Endpoint

```http
POST /v1/endpoints
```

```json
{
  "url": "https://receiver.example.com/hooks/orders",
  "description": "Production orders",
  "event_types": ["invoice.paid", "user.created"]
}
```

Response `201 Created` includes the Endpoint plus `secret`:

```json
{
  "id": "ep_...",
  "url": "https://receiver.example.com/hooks/orders",
  "description": "Production orders",
  "event_types": ["invoice.paid", "user.created"],
  "status": "pending_verification",
  "disabled_reason": null,
  "consecutive_failures": 0,
  "last_success_at": null,
  "last_failure_at": null,
  "created_at": "2026-12-10T09:30:00.000Z",
  "updated_at": "2026-12-10T09:30:00.000Z",
  "secret": "whsec_..."
}
```

The secret is returned only here and from the dashboard's reveal action. It is never returned by `GET /v1/endpoints`. Creating an Endpoint sends an `endpoint.verification` Delivery with payload `{ "challenge": "..." }`; it must return `2xx` within 10 seconds. The Endpoint stays `pending_verification` until then. The verification Delivery counts against the Plan.

URLs must be `http` or `https` on the scheme's default port, without credentials. IP-literal hosts, private or reserved addresses, and redirects are blocked. A blocked URL returns `422 unprocessable` with a `url` detail. The 3-Endpoint limit is enforced here; a fourth returns `429 endpoint_quota_exceeded`.

### List and Get Endpoints

`GET /v1/endpoints` uses the standard pagination envelope. `GET /v1/endpoints/ep_...` returns one Endpoint. Neither includes the signing secret.

### Update an Endpoint

```http
PATCH /v1/endpoints/ep_...
```

Accepts any of `url`, `description`, and `event_types`. Changing the URL resets the Endpoint to `pending_verification` and sends a new verification Delivery. Changing only the description or subscriptions keeps the current status. The signing secret does not change in v1; rotation is a v1.1 feature.

### Delete an Endpoint

`DELETE /v1/endpoints/ep_...` returns `204 No Content`. Future Deliveries stop immediately. Historical Deliveries remain readable with the Endpoint URL snapshot. The signing secret is revoked.

### Verify an Endpoint

`POST /v1/endpoints/ep_.../verify` resends the verification Delivery and returns `202`. It is allowed only while the Endpoint is `pending_verification`; an `active` Endpoint returns `409 conflict`. The request is rate-limited to one per minute per Endpoint.

### Enable and Disable an Endpoint

- `POST /v1/endpoints/ep_.../disable` sets `status: "disabled"` and `disabled_reason: "manual"`. It returns `200` with the Endpoint.
- `POST /v1/endpoints/ep_.../enable` is allowed only for a disabled Endpoint. It sets `status: "active"`, clears `disabled_reason`, and resets `consecutive_failures` to 0. It returns `200` with the Endpoint.

Enabling does not replay missed Events and does not require re-verification. A still-broken Endpoint auto-disables again after 20 terminal failures.

## Deliveries

A Delivery resource:

```json
{
  "id": "dlv_...",
  "event_id": "evt_...",
  "endpoint_id": "ep_...",
  "endpoint_url": "https://receiver.example.com/hooks/orders",
  "status": "dead_letter",
  "attempt_count": 7,
  "next_attempt_at": null,
  "replay_of_delivery_id": null,
  "created_at": "2026-12-10T09:30:00.100Z",
  "completed_at": "2026-12-11T09:42:30.000Z"
}
```

`status` is `pending`, `in_progress`, `succeeded`, `failed`, or `dead_letter`. `failed` is a permanent failure; `dead_letter` means all seven Attempts were used. `next_attempt_at` is set only while `pending`.

`GET /v1/deliveries` accepts `event_id`, `endpoint_id`, `status`, `limit`, and `cursor`. It uses the standard pagination envelope.

### Get a Delivery

`GET /v1/deliveries/dlv_...` returns the Delivery plus its Attempts:

```json
{
  "id": "dlv_...",
  "event_id": "evt_...",
  "endpoint_id": "ep_...",
  "endpoint_url": "https://receiver.example.com/hooks/orders",
  "status": "dead_letter",
  "attempt_count": 7,
  "next_attempt_at": null,
  "replay_of_delivery_id": null,
  "created_at": "2026-12-10T09:30:00.100Z",
  "completed_at": "2026-12-11T09:42:30.000Z",
  "attempts": [
    {
      "attempt_number": 1,
      "outcome": "retryable_failure",
      "response_status": 503,
      "duration_ms": 182,
      "error_code": null,
      "error_message": null,
      "response_body": "upstream unavailable",
      "started_at": "2026-12-10T09:30:00.120Z",
      "completed_at": "2026-12-10T09:30:00.302Z"
    }
  ]
}
```

`outcome` is `succeeded`, `retryable_failure`, or `permanent_failure`. `response_status` is `null` for network errors, timeouts, and blocked targets. `response_body` is truncated to 2 KB.

`error_code` is a stable value such as `timeout`, `dns_failure`, `connection_refused`, `tls_error`, `blocked_ssrf`, or `invalid_url`. `error_message` is English and meant for logs; the dashboard renders the localized sentence from the code. Neither field follows `Accept-Language`.

### Replay a Delivery

```http
POST /v1/deliveries/dlv_.../replay
```

Response `202 Accepted`:

```json
{
  "id": "dlv_new...",
  "event_id": "evt_...",
  "endpoint_id": "ep_...",
  "replay_of_delivery_id": "dlv_old...",
  "status": "pending",
  "created_at": "2026-12-10T10:00:00.000Z"
}
```

Replay is allowed only for a terminal Delivery (`succeeded`, `failed`, or `dead_letter`); a `pending` or `in_progress` Delivery returns `409 conflict`. The Event must still be retained, otherwise `404 not_found`. The new Delivery has the same Event ID and a new Delivery ID, and counts against the Plan. The original Delivery and its Attempts are preserved.

## Usage

```http
GET /v1/usage
```

```json
{
  "plan": "free",
  "period_start": "2026-12-10T00:00:00.000Z",
  "period_end": "2026-12-11T00:00:00.000Z",
  "deliveries": { "used": 128, "limit": 500 },
  "attempts": { "used": 203, "limit": 1000 },
  "storage": { "used_bytes": 4200000, "limit_bytes": 104857600 },
  "endpoints": { "used": 2, "limit": 3 },
  "retention_days": 30
}
```

`period_end` is the next UTC midnight. Storage is Event storage as defined in ADR-0005.

## Rate limits

| Surface                          | Limit                            |
| -------------------------------- | -------------------------------- |
| `POST /v1/events`                | 60 requests/min per Workspace    |
| `POST /v1/deliveries/:id/replay` | 10 requests/min per Workspace    |
| `POST /v1/endpoints/:id/verify`  | 1 request/min per Endpoint       |
| Other `/v1` reads                | 120 requests/min per Workspace   |
| Auth endpoints                   | 10 requests/min per IP           |
| Demo Replay                      | 1 request/10 seconds per session |

These are burst limits; daily quotas are separate. A `429 rate_limited` response includes `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`.

## Pagination

All list endpoints return:

```json
{
  "data": [],
  "has_more": false,
  "next_cursor": null
}
```

`limit` defaults to 20 and is capped at 100. The cursor is opaque and must be passed back unchanged. Lists are ordered by `created_at` descending, then `id` descending.

## SDK

The preferred package name is `@signet/sdk`; `signet-webhooks` is the fallback if the npm scope is unavailable. The client is a thin typed `fetch` wrapper with no runtime dependencies.

```ts
import { Signet } from "@signet/sdk";

const signet = new Signet({
  apiKey: process.env.SIGNET_API_KEY!,
  locale: "am", // optional; "en" by default
});

await signet.events.send(
  { type: "invoice.paid", payload: { invoice_id: "inv_123" } },
  { idempotencyKey: "order-123" },
);

const events = await signet.events.list({ limit: 20 });
const endpoint = await signet.endpoints.create({
  url: "https://receiver.example.com/hooks/orders",
  eventTypes: ["invoice.paid"],
});
await signet.deliveries.replay("dlv_...");
const usage = await signet.usage.get();
```

`locale` is sent as `Accept-Language` and only affects error messages. SDK errors expose `code`, `message`, `requestId`, and `details`; `code` is always English.

Signature verification is a separate entry point so server code does not import the client:

```ts
import { verifySignature } from "@signet/sdk/webhooks";

const valid = await verifySignature({
  body: rawBody,
  headers: request.headers,
  secret: process.env.SIGNET_WEBHOOK_SECRET!,
});
```

## OpenAPI

`GET /openapi.json` returns the OpenAPI schema. `GET /docs` serves a read-only API reference. The schema is generated from the NestJS DTOs, and the SDK types are generated from it so the contract cannot drift silently. In v1 the schema and `/docs` are English only; the bilingual integration guide lives on the landing.
