# Signet — Design System

**Palette:** Harvest · **Status:** Settled for color, type, and corner radius ·
**Source of truth:** [`signet.pen`](./signet.pen) (Pencil variables + the three
specimen boards below) · **Last updated:** 2026-12-10

> Blush cream, terracotta, and ochre. Earthy, editorial, grounded.
> Sharp by default. Roundness is reserved for state, never for emphasis.
> Elevation is a line and a tint — not a shadow.

This file is the human-readable record of the tokens settled in `signet.pen`.
If this file and the `.pen` variables ever disagree, the `.pen` variables win —
then fix this file in the same commit.

## 0. Source boards in `signet.pen`

| Frame                         | What it settles                                                             |
| ----------------------------- | --------------------------------------------------------------------------- |
| `Color Scheme - Harvest`      | The 8 core color roles (see §2), plus success/danger pairs in the variables |
| `Type Specimen - Harvest`     | The bilingual type system: Latin + Ge'ez faces, sizes, line heights (§3)    |
| `Surfaces & Radius - Harvest` | The corner-radius lane `0 / 2 / 4 / 8 / 16 / 999` and control specs (§4)    |

There are no reusable components in the `.pen` file yet. Everything in §6 is
drawn per-board, not yet componentized.

## 1. Principles

1. **Sharp lane.** Corners stay small (0–8px) for everything ordinary. 16px and
   pill (999) are reserved, per §4.
2. **Line and tint, not shadow.** Separation comes from a 1px `$line` border
   and the paper → surface tint step. No drop shadows.
3. **Status is never color-only.** Every status pill is dot + text label +
   color (§6).
4. **Bilingual by default.** English and Amharic (`en` / `am`) are both
   first-class (see `GLOSSARY.md` → Locale, and ADR-0008). Ge'ez type runs
   ~1px larger and taller than Latin at the same role (§3).
5. **Machine data looks like machine data.** IDs, timestamps, routes, and
   status codes are always `$font-mono` with tabular numerals.
6. **Amharic copy in `signet.pen` is a rendering sample, not final product
   copy.** Do not ship strings copied from the specimen boards.

## 2. Color

### 2.1 Tokens

Pen variable names are the canonical token names. Values below are the
current variable values (no light/dark theming exists yet — see §8).

| Pen variable    | Hex       | Role                           | Use                                                                              |
| --------------- | --------- | ------------------------------ | -------------------------------------------------------------------------------- |
| `$paper`        | `#FFEFE8` | Page background                | App canvas, table body, inverted-strip text                                      |
| `$surface`      | `#FFF8F2` | Raised surface                 | Cards, inputs, buttons, pills on `$paper`                                        |
| `$ink`          | `#1A1410` | Primary text / inverse surface | Headings, body text, dead-letter pill, dark strips                               |
| `$muted`        | `#7D6A5B` | Secondary text                 | Meta lines, labels, captions (see contrast note)                                 |
| `$line`         | `#E7D6C9` | Border / divider               | 1px strokes, hairline rules, table row separators                                |
| `$primary`      | `#A95A28` | Primary action (terracotta)    | Primary button fill, retrying dot, accent marks                                  |
| `$primary-text` | `#8F4519` | Action text on light           | Eyebrows, table headers, ghost-button and selected-chip text, retrying-pill text |
| `$secondary`    | `#DAA260` | Secondary accent (ochre)       | Accents **on `$ink` only** — e.g. hero numerals, accent-strip labels             |
| `$accent`       | `#F0DDD1` | Soft tint fill                 | Retrying pill background, table head, method chips, soft tiles                   |
| `$success`      | `#2A6E4C` | Success                        | Succeeded/delivered dot + text                                                   |
| `$success-soft` | `#E3F0E8` | Success fill                   | Succeeded/delivered pill background                                              |
| `$danger`       | `#A62B22` | Danger                         | Failed dot + text, error status codes                                            |
| `$danger-soft`  | `#F7E2DF` | Danger fill                    | Failed pill background                                                           |

CSS equivalents (for implementation; names follow the Pen variables):

```css
:root {
  --paper: #ffefe8;
  --surface: #fff8f2;
  --ink: #1a1410;
  --muted: #7d6a5b;
  --line: #e7d6c9;
  --primary: #a95a28;
  --primary-text: #8f4519;
  --secondary: #daa260;
  --accent: #f0ddd1;
  --success: #2a6e4c;
  --success-soft: #e3f0e8;
  --danger: #a62b22;
  --danger-soft: #f7e2df;
}
```

### 2.2 Rules

- Page = `$paper`; cards/inputs/controls sitting on it = `$surface`.
  The paper→surface step plus a 1px `$line` stroke is the entire elevation
  model. No shadows.
- **Buttons:** primary = `$primary` fill + `$surface` text · secondary =
  `$surface` fill + 1px `$line` border + `$ink` text · ghost = no fill,
  `$primary-text` text.
- **Text on light surfaces:** `$ink` for primary, `$muted` for secondary,
  `$primary-text` where the text is an action/eyebrow/header. Never set
  `$primary` as body text — use `$primary-text` (darker, passes AA).
- **`$secondary` (ochre) is for dark backgrounds only.** On `$paper`/`$surface`
  it does not carry text.
- **Never bind raw hex** for surfaces, strokes, or text — every rendered
  color resolves to a `$variable`. (All three boards were tokenized in the
  2026-12-10 cleanup; re-audits must keep returning zero raw hex.)

### 2.3 Contrast (WCAG AA, computed 2026-12-10)

| Pair                                                 | Ratio                  | Verdict                                      |
| ---------------------------------------------------- | ---------------------- | -------------------------------------------- |
| `$ink` on `$surface`                                 | 17.34 : 1              | AAA                                          |
| `$ink` on `$paper`                                   | 16.30 : 1              | AAA                                          |
| `$paper` on `$ink` (inverted strips)                 | 16.30 : 1              | AAA                                          |
| `$secondary` on `$ink`                               | 8.09 : 1               | AAA                                          |
| `$primary-text` on `$surface` / `$paper` / `$accent` | 6.58 / 6.19 / 5.26 : 1 | AA                                           |
| `$danger` on `$danger-soft`                          | 5.65 : 1               | AA                                           |
| `$success` on `$success-soft`                        | 5.21 : 1               | AA                                           |
| `$surface` on `$primary` (primary-button text)       | 4.78 : 1               | AA                                           |
| `$muted` on `$surface` / `$paper`                    | 4.89 / 4.59 : 1        | AA — tightest pair; secondary/meta text only |

## 3. Typography

Two scripts, five faces. Latin carries the UI; Ge'ez has a display face and a
UI face. **Do not substitute faces across roles.**

### 3.1 Font roles

| Pen variable        | Face               | Role                                                                                                                                                                |
| ------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `$font-sans`        | **DM Sans**        | Every Latin UI surface: headings, body, buttons, labels                                                                                                             |
| `$font-mono`        | **DM Mono**        | Machine data only — event IDs, timestamps, routes, status codes, payloads; also eyebrows/section labels (uppercase, letter-spaced). Tabular numerals                |
| `$font-display`     | **Rubik Mono One** | **Accent only.** Single-weight display face: the `Signet` wordmark, hero numerals (`200`), accent phrases (`REPLAY · INSPECT · RETRY`). Never body text, never data |
| `$font-ethiopic`    | **Habesha Serif**  | Ge'ez display: headlines and the `ሲግኔት` wordmark. The local file is the _Distort_ cut — a poster face, too dense for tables                                         |
| `$font-ethiopic-ui` | **Weldba**         | Ge'ez UI: body, labels, pills at small sizes                                                                                                                        |

Notes:

- **Fallback:** ship a stack so Ge'ez falls back inside mixed lines
  (e.g. a Latin run followed by Amharic in the same paragraph must not fall
  back to a system Ethiopic font). Exact implementation stack is a build-time
  decision; the requirement is the fallback behavior.
- Some specimen nodes spell the UI face `weldba` (lowercase) instead of
  `$font-ethiopic-ui` — treat `$font-ethiopic-ui` / **Weldba** as canonical.
- **Fonts in production:** DM Sans, DM Mono, and Rubik Mono One (Google
  Fonts) for Latin; Habesha Serif for Ge'ez display and Weldba (Waldba
  Wookianos) for Ge'ez UI. All five are production typefaces for Signet;
  the Ethiopic TTFs live in `design/`.

### 3.2 Type scale (bilingual)

Sizes are Latin / Ge'ez. Ge'ez is +1px and taller — never set Ge'ez type at
the Latin size and let line-height clip it.

| Role                    | Latin                                                | Ge'ez                     | Latin line-height | Ge'ez line-height | Notes                                                                  |
| ----------------------- | ---------------------------------------------------- | ------------------------- | ----------------- | ----------------- | ---------------------------------------------------------------------- |
| Display (page)          | DM Sans 600, 48                                      | Habesha Serif 50          | 1.05              | 1.4               | Hero only ("Every delivery, on the record.")                           |
| Display                 | DM Sans 600, 32                                      | Habesha Serif 33          | 1.2               | 1.45              | Section-scale display                                                  |
| Heading                 | DM Sans 600, 24                                      | Habesha Serif 26          | 1.2               | 1.45              | "Delivery detail"                                                      |
| Body                    | DM Sans 16                                           | Weldba 17                 | 1.5 (prose)       | 1.55              | Table rows in the specimen use 1.2 / 1.45                              |
| Label                   | DM Sans 500, 12                                      | Weldba 13                 | 1.4               | 1.45              | Uppercase in UI ("SIGNING SECRET")                                     |
| Mono / machine data     | DM Mono 13                                           | DM Mono 13                | 1.4–1.5           | 1.45              | IDs, `200 OK · 128ms`, timestamps                                      |
| Eyebrow (section label) | DM Mono 10.5–11, letter-spacing 1.2, `$primary-text` | Weldba ~11–12             | —                 | —                 | "TYPE SCALE / BILINGUAL" rows, with a 1px `$line` rule beside or below |
| Wordmark                | Rubik Mono One 44 (`Signet`)                         | Habesha Serif 44 (`ሲግኔት`) | 1.25 (Ge'ez)      | —                 | Specimen lockup only — not yet a logo (§9)                             |
| Accent numeral          | Rubik Mono One 56                                    | —                         | —                 | —                 | On `$ink` strips, `$secondary` fill                                    |

Line-height rule of thumb from the specimen: **Latin 1.05–1.35, Habesha Serif
display 1.35–1.4, Weldba UI 1.5–1.6.** (Scale-table rows use 1.45 for Ge'ez
across roles; keep Ge'ez ≥ 1.35 everywhere.)

Weights in use: DM Sans 500 (labels/buttons-secondary) and 600 (headings,
primary buttons, pills); DM Mono regular; Rubik Mono One regular (only
weight); Habesha Serif / Weldba regular as drawn.

## 4. Corner radius — the sharp lane

Canonical rule from `Surfaces & Radius - Harvest`. This section wins over any
radius drawn on the older specimen boards (§8).

| Radius | Token use       | Where                                                                         |
| ------ | --------------- | ----------------------------------------------------------------------------- |
| `0`    | Tables, images  | Full-bleed tables: no rounding, no shadow, rows separated by 1px `$line`      |
| `2`    | Inputs, chips   | Text fields, selects, method chips (`POST`/`GET`). **Pills are never inputs** |
| `4`    | Buttons, nav    | Primary/secondary/ghost buttons, small in-card buttons (Replay)               |
| `8`    | Cards, menus    | Event cards, menus, machine-data blocks                                       |
| `16`   | Sheets, lens    | Sheets and glass lenses — **only over imagery or modals**                     |
| `999`  | Status, avatars | Status pills (dot + label), avatars. **No pill buttons**                      |

Rules:

- **Sharp by default.** If two radii could apply, pick the smaller.
- **Nesting:** a child radius is ≤ its parent's, computed as
  `parent − padding` when flush — with one sanctioned exception: a status
  pill (`999`) inside a card (`8`) keeps `999` (per the specimen's CardNote).
- **Borders:** 1px `$line` on `$surface` controls/cards; the border is what
  reads as separation, not a shadow.

### 4.1 Control specs drawn in the specimen

- Buttons: `4px` radius, 36–38px tall, 1px `$line`; label DM Sans 12.5–14.
- Inputs/selects: `2px` radius, 38px tall, `$surface` fill, 1px `$line`;
  field labels above in DM Mono 9 uppercase `$muted`; values in DM Mono
  (URLs/IDs) or DM Sans (plain choices).
- Method chips: selected = `$accent` fill + `$primary-text` DM Mono text;
  unselected = `$surface` fill + 1px `$line` + `$muted` text.

## 5. Elevation

There is exactly one elevation treatment: **a 1px `$line` border plus a tint
step** (`$paper` → `$surface`, or `$accent` fills). No shadows, no glows.
Dark strips (`$ink` fill, `$paper` text) are used for accent bands, not as a
depth cue.

## 6. Components in use (as drawn)

Not yet reusable components in the `.pen` — patterns to componentize next.

- **Primary button** — `$primary` fill, `4px` (canonical), `$surface`
  DM Sans 600 label. E.g. "Replay delivery", "Send test event".
- **Secondary button** — `$surface` fill, 1px `$line`, 4px, `$ink` label.
- **Ghost button** — transparent, `$primary-text` label.
- **Status pill** — `999`, dot + label + color, soft fill:
  Delivered/Succeeded = `$success-soft`/`$success` ·
  Retrying = `$accent`/`$primary-text` (dot `$primary`) ·
  Failed = `$danger-soft`/`$danger` ·
  Pending = `$surface` + 1px `$line` + `$muted` ·
  Dead letter = `$ink` fill + `$paper` text.
  Amharic pills use Weldba instead of DM Sans.
- **Event ID block** — `$surface`, 1px `$line`, 8px; ID in DM Mono 13,
  meta (`200 OK · 128ms · attempt 3/5`) in DM Mono 11 `$muted`.
- **Eyebrow + rule** — 7×7 `$primary` square (header) or DM Mono
  letter-spaced label in `$primary-text`, paired with a 1px `$line` rule.
- **Accent strip** — `$ink` band: Rubik Mono One phrase in `$paper` + label in
  `$secondary`, hero numeral in `$secondary`. Brand moments only.

## 7. Bilingual rules (EN / አማርኛ)

- Every Latin role has a Ge'ez counterpart (§3.2) — design both columns or
  neither.
- Habesha Serif for Ge'ez display/headings; Weldba for Ge'ez body, labels,
  pills, and small UI. DM Mono rows may carry Amharic meta text in the
  specimen, but Latin machine data stays DM Mono.
- Mixed lines must fall back per-script (§3.1), never to a system font.
- Amharic strings in `signet.pen` are typesetting samples. Final copy comes
  from the message catalog (English source of truth — see `GLOSSARY.md`).

## 8. Known drift & open issues

Recorded so the next person doesn't have to rediscover them. Fix in the
`.pen` when next touching those boards; this file already states the
canonical rule.

1. ~~**Button radius drift.**~~ **Resolved 2026-12-10:** all boards now use
   the §4 lane exclusively (buttons `4px`, cards `8px`, pills `999`); re-audit
   returns only `2/4/8/16/999`.
2. ~~**Specimen-board styling is not product styling.**~~ **Resolved
   2026-12-10:** the Color Scheme board's raw hex and IBM Plex/Fraunces board
   type are gone — every fill/stroke is a `$variable` and every text node uses
   a `$font-*` variable. Zero raw hex on re-audit.
3. **No dark mode.** All variables are single-valued; there is no `mode`
   theme axis in the `.pen` yet. Branding work (§9) must decide whether
   Harvest gets a dark variant before any dark asset is produced — do not
   invent one ad hoc.
4. **No reusable components yet** in `signet.pen`; §6 patterns are drawn, not
   componentized.

## 9. Not yet designed (branding backlog)

Deliberately out of scope for this file — the tokens above are the
constraints these will be built under:

- Logo / wordmark — not yet designed. All previous logo explorations were
  wiped 2026-12-10; nothing is picked and no master file exists yet. When
  restarted: finalize marketing-header lockup (icon + wordmark), dashboard
  logo-only variant, favicon cut, exported variants
- App icon
- Favicon set
- OG image
- Social post cards

Open decisions for that work: app-icon corner treatment vs. the `16px`
sheet/lens rule and platform masks; whether favicon/OG use `$paper` or `$ink`
grounds; dark-mode grounds (see §8.3).

## 10. Files

| File                                    | What it is                                                              |
| --------------------------------------- | ----------------------------------------------------------------------- |
| `design/signet.pen`                     | Source of truth — Pen variables + the three Harvest boards              |
| `design/DESIGN.md`                      | This file                                                               |
| `design/Habesha_Serif_Distort_*.ttf`    | Habesha Serif (Ge'ez display) as used in the specimen                   |
| `design/Waldba_Wookianos_Regular_*.ttf` | Waldba Wookianos (Ge'ez UI, Pen label "Weldba") as used in the specimen |
| `design/refs/`                          | Reference material (currently empty)                                    |
