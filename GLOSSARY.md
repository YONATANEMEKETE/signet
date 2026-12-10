# Signet

Signet is outbound webhook infrastructure. A **Workspace** submits **Events**; Signet delivers each one to the Workspace's subscribed **Endpoints** and records every **Attempt**.

Signet's customer is a **Workspace**. A Workspace's customer is a **Receiver**. Never use "customer" unqualified.

## Language

**Workspace**:
The tenant that owns Endpoints, API keys, and Events.
_Avoid_: Account, organization, project, team

**Demo workspace**:
The shared, read-only Workspace that presents the seven seeded scenarios. Its only write is Replay.
_Avoid_: Sandbox, playground, sample account

**User**:
A person who signs in to a Workspace.
_Avoid_: Member, admin, customer

**API key**:
A secret credential that authenticates a Workspace's backend when it submits Events.
_Avoid_: Token, secret, signing secret

**Endpoint**:
A URL, owned by a Receiver, that a Workspace has registered to receive selected Event types.
_Avoid_: Webhook, URL, destination, target

**Receiver**:
The party that operates an Endpoint and consumes Deliveries.
_Avoid_: Customer, client, subscriber, consumer

**Event**:
A message a Workspace submits to Signet for delivery to its subscribed Endpoints.
_Avoid_: Webhook, payload, message, notification

**Event type**:
A dot-named label, such as `invoice.paid`, that determines which Endpoints receive an Event.
_Avoid_: Topic, channel, event name

**Event storage**:
The total UTF-8 size of a Workspace's retained Event types and payloads, capped at 100 MB.
_Avoid_: Database size, disk usage

**Delivery**:
The intent to send one Event to one Endpoint, tracked from creation to a terminal outcome.
_Avoid_: Job, message, webhook

**Attempt**:
A single HTTP request made while carrying out a Delivery. A retry is an Attempt caused by an earlier failed Attempt.
_Avoid_: Try

**Signing secret**:
A per-Endpoint secret used to sign Delivery requests so the Receiver can verify they came from Signet.
_Avoid_: API key, webhook secret

**Replay**:
A manual request to create a new Delivery for an existing Event, either after a failure or to repeat a successful Delivery.
_Avoid_: Retry, resend

**Dead letter**:
A Delivery that has exhausted its automatic Attempts and remains failed until manually replayed.
_Avoid_: Failed delivery, DLQ

**Delivery worker**:
The HTTP endpoint that performs one Attempt when QStash invokes it. It is not a long-running process.
_Avoid_: Background worker, consumer, queue worker

**Plan**:
The set of limits attached to a Workspace. V1 has exactly one Plan, named Free.
_Avoid_: Tier, subscription, pricing

**Usage period**:
A UTC day over which Deliveries and Attempts are counted against a Workspace's Plan.
_Avoid_: Billing period, quota window

**Maintenance run**:
The scheduled job that prunes expired Events, enforces storage caps, and resets the Demo workspace.
_Avoid_: Cleanup, cron, nightly job

**Locale**:
One of the languages Signet presents, `en` or `am`. It is chosen per surface and never stored on the User.
_Avoid_: Language setting, translation, region

**Message catalog**:
The typed set of user-facing strings for one surface in one Locale. English is the source of truth; Amharic is checked against it.
_Avoid_: Translation file, strings file, i18n bundle
