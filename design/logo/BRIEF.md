# Signet — logo brief (from scratch, 2026-12-10)

**Name:** Signet · ሲግኔት
**What it does:** outbound webhook infrastructure — a Workspace submits an
Event, Signet delivers it to subscribed Endpoints and records every Attempt
(retry, replay, dead letter). See `GLOSSARY.md`.
**Audience:** developers wiring up endpoints.
**Adjectives:** precise · grounded · sharp · accountable (the record)

**Avoid:** letter monogram / first-letter marks (explicit user rule);
cold-blue dev-tool defaults; literally drawing a bell/rocket/mail; a loop of
three hooks (an existing library mark does this — do not recreate).

## Word map → intersections

- webhook → hook, outgoing arrow, endpoint ring, node-to-node route
- delivery / attempt → path with a destination, retry node, arrival dot
- record / ledger → log lines, stamp impression, sealed entry
- signet (name meaning) → seal/stamp square
- precision / infra → right angles, diagram wiring, tabular strokes

Intersections picked for concepts:

1. **Hook-to-ring:** the hook of "webhook" lands *on* the endpoint ring —
   one gesture from source dot to ring.
2. **Seal-break:** the seal square (Signet's name) broken at one corner,
   with the event dot escaping out — a sealed record being delivered.
3. **Relay route:** infra-diagram wiring — square source node, right-angle
   route, retry node mid-path, endpoint ring.

## Constraints

- Works at 16 px, in one colour, reversed; built black-first (Phase 4–5),
  coloured into Harvest tokens only after a direction is picked.
- Sharp corners (Harvest sharp lane). No gradients, no live text in marks.
- Placements: marketing header = icon + wordmark; dashboard = logo only.

## Longlist considered (12, one line each)

Hook-to-ring · seal-break · relay route · payload `{•}` · ledger bars ·
outbox arrow · event stream converging · endpoint target · check-turning
route · braces core · stacked outbox · escaping dot from ring.
Picked the three strongest, most different: A pictorial curve, B emblem,
C diagrammatic route.

## Decision (2026-12-10)

**Picked: B — Seal Break.** A collapsed at 16px; C dissolved at small sizes
and read as a key. B was strongest at 32px unmodified and encodes both the
name (seal) and the product (event escaping).

- Master mark: `signet-seal-break.svg` (Harvest primary `#A95A28`; geometry
  identical to the audited black concept B v3 — 256 grid, stroke 26, dot r14).
- Selection record: `concept-sheet.png`.
- In-pen lockups: `Logo - Seal Break` board in `design/signet.pen`
  (marketing header icon+wordmark; dashboard logo-only EN/AM).
