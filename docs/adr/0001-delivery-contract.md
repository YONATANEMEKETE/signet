# Delivery is at-least-once and unordered

Signet delivers each Event to each subscribed Endpoint at least once. A Delivery succeeds on any 2xx response. An Attempt that ends in a network error, a 10-second timeout, 408, 425, 429, or 5xx is retryable. Any other 3xx or 4xx response, an invalid URL, or a blocked SSRF target ends the Delivery permanently as `failed`. A Delivery whose seventh Attempt fails with a retryable error becomes a `dead_letter`.

The seven Attempts are scheduled immediately, then at approximately 30 seconds, 2 minutes, 10 minutes, 1 hour, 6 hours, and 17 hours, with equal jitter: each delay is drawn uniformly from the upper half of its nominal window (`delay/2 + random(0, delay/2)`). The retry window is about 24 hours. Each Attempt has a 10-second total timeout covering connection, TLS, request, and response. `Retry-After` does not alter the schedule in v1.

Signet makes no ordering guarantee: serializing Deliveries per Endpoint would let one slow or failing Receiver block every later Event. Receivers deduplicate on the Event ID, which is stable across Attempts and Replays.

Replay creates a new Delivery for the same Event and Endpoint, with its own Attempt history, while preserving the original Delivery and its Attempts. An Endpoint is auto-disabled after 20 consecutive terminal Delivery failures; any successful Delivery resets the counter. Re-enabling is manual and does not deliver Events that arrived while the Endpoint was disabled. A Replay counts as a new Delivery against the Plan.

**Considered Options**: per-Endpoint ordered delivery, rejected for v1 because head-of-line blocking and retry semantics would dominate the delivery engine; full jitter, rejected because it can collapse a 17-hour retry to minutes and make the timeline hard to explain; exactly-once delivery, rejected because it requires Receiver cooperation.

**Consequences**: Receivers must tolerate duplicate and out-of-order Deliveries, verify signatures against the raw body, and deduplicate on the Event ID. Replay is safe because Event IDs are stable. A Delivery can be delayed when the Workspace's daily Attempt budget is exhausted; ADR-0005 defines when it waits for the next Usage period and when it becomes a Dead letter. The worker's Redis lock prevents most duplicate concurrent Attempts, but it is not a correctness guarantee; a crash after the HTTP request can still produce a duplicate, which is why the contract is at-least-once.
