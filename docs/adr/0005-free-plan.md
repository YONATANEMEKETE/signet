# V1 has one Free Plan with hard limits

Signet v1 ships exactly one Plan, named **Free**. There is no pricing page and no billing. The Plan keeps public signups inside the vendor free tiers and gives the product a legible usage model.

Limits per Workspace:

- 3 Endpoints, regardless of status.
- 500 Deliveries per Usage period (UTC day).
- 1,000 Attempts per Usage period, with a soft stop at 900 scheduled Attempts; the remaining 100 are headroom for duplicate Attempts caused by infrastructure retries.
- 100 MB of Event storage.
- 30-day Event retention.
- 32 KB maximum Event payload.

A Delivery is one Event × one subscribed Endpoint, so one Event matching three Endpoints consumes three Deliveries. Ingest resolves the matching Endpoints and reserves the Deliveries atomically; if the Event would exceed the Delivery limit, the API returns `429 delivery_quota_exceeded` and writes nothing. Replay counts as a new Delivery. An Event that matches no Endpoints is still stored and counts against storage, but not against Deliveries.

When the next Attempt would exceed the Attempt budget, Signet schedules it for the next UTC midnight if that is still inside the Delivery's 24-hour retry window; otherwise the Delivery becomes a Dead letter with reason `attempt_quota_exceeded`. The API never silently drops an Event.

Event storage is the UTF-8 byte length of each Event's `type` and serialized `payload`; database overhead and indexes are not counted. When a new Event would exceed 100 MB, Signet evicts the oldest Events whose Deliveries are all terminal, cascading to their Deliveries and Attempts, until the new Event fits. If no Event can be evicted, the API returns `429 storage_quota_exceeded`. Retention deletes Events older than 30 days with the same cascade. Ingest enforces both limits synchronously; the nightly maintenance run reconciles them.

The dashboard Usage page and `GET /v1/usage` show Deliveries, Attempts, storage, Endpoints, and the next reset time. The landing lists the limits. The Plan is not a trial and does not expire.

**Considered Options**: 1,000 Deliveries/day with 1,000 Attempts/day (one failing Receiver can consume the day's budget); 250 Deliveries/day (too small to demonstrate a real integration); a paid tier (no billing in v1); 14-day retention (makes webhook debugging painful).

**Consequences**: Limits are visible product behavior, not hidden throttles. Eviction is destructive but predictable, and the dashboard warns as storage approaches 100 MB. The advertised 1,000 Attempts is a ceiling that includes retry headroom; the Usage page shows scheduled Attempts. A bad Receiver can exhaust a Workspace's daily Attempt budget and delay its other Deliveries until the next UTC day.
