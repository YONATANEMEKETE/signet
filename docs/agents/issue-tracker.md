# Issue tracker: GitHub Issues + specs in the repo

Issues live in GitHub Issues on `YONATANEMEKETE/signet`. Feature specs and
wayfinding maps live in the codebase under `.scratch/`.

## Conventions

- Issues are GitHub issues, never markdown ticket files. Create and read them
  with `gh issue ...` or the GitHub UI.
- Triage state is a GitHub label (see `triage-labels.md`). Work type uses
  `type:*` labels, area uses `area:*` labels, and the GitHub Project board
  tracks status.
- One spec per feature: `.scratch/<feature-slug>/spec.md`, committed in the
  repo and linked from the feature's epic issue. Do not recreate
  `.scratch/<feature-slug>/issues/`; implementation tickets are GitHub issues
  that link back to the spec path.
- Ticket conversation and decisions live on the GitHub issue. Specs record
  settled decisions; PRs close issues with `Closes #<number>`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue:

```sh
gh issue create --title "<title>" --body "<body>" --label "<label>"
```

Use the labels from `triage-labels.md` plus `type:*`/`area:*` labels. Link the
spec path in the body when the issue belongs to a slice. Add the issue to the
Project board.

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number> --comments`, or open the URL the user passes. If
the issue links a spec under `.scratch/<feature-slug>/spec.md`, read it too.

## Wayfinding operations

Used by `/wayfinder`. The **map** stays a repo file at
`.scratch/<effort>/map.md` (Notes / Decisions-so-far / Fog body).

- **Child ticket**: a GitHub issue labelled `wayfinder` whose body starts with
  `Effort: <effort>`, `Type: research|prototype|grilling|task`, and
  `Blocked by: #NN, #NN` when applicable. Link it from the map.
- **Blocking**: a ticket is unblocked when every issue listed in its
  `Blocked by:` line is closed.
- **Frontier**: open `wayfinder` issues for the effort that are unblocked and
  unassigned; first by issue number wins.
- **Claim**: assign yourself and set the issue's Project status to
  `In Progress` before starting.
- **Resolve**: answer in a comment, close the issue, then append a context
  pointer (gist + issue link) to the map's Decisions-so-far in `map.md`.
