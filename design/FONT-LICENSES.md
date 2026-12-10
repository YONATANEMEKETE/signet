# Font license register — Signet

Checked 2026-12-10. This register records what each face in `design/` and
`signet.pen` may legally be used for. **No license found = no rights granted.**
Free to download is not a license.

| Face (Pen variable) | Copyright / designer | License | Production use |
| --- | --- | --- | --- |
| DM Sans (`$font-sans`) | Google Fonts | SIL OFL 1.1 | ✅ Use, embed, redistribute font with license |
| DM Mono (`$font-mono`) | Google Fonts | SIL OFL 1.1 | ✅ Use, embed, redistribute font with license |
| Rubik Mono One (`$font-display`) | Google Fonts | SIL OFL 1.1 | ✅ Use, embed, redistribute font with license |
| Waldba Wookianos (`$font-ethiopic-ui`, spelled "Weldba" in the Pen) | © 2023 Raey Type, derived from Senamirmir Project WashRa 4.1 (© 1998–2008; designer Abass Belay Alamnehe) | **SIL OFL 1.1** — see `Waldba_Wookianos_OFL.txt` | ✅ Commercial use + embedding OK; ship the OFL text with any redistribution of the font file; don't sell the font alone; modified versions can't use the reserved names |
| Habesha Serif Distort (`$font-ethiopic`) | Behailu Berento / TypeHabesha, Addis Ababa | **None found — no license granted** | ⛔ Internal prototyping in `signet.pen` only. Do not embed in production, redistribute the TTF, or ship it in brand assets until written permission is obtained (see below) |

## Habesha Serif Distort — handling decision (2026-12-10)

What was found:

- The download came with no license (`Habesha_Serif_LICENSE.txt` in this
  folder is the provenance record of that download: Font.et, "Unknown
  License", "check with the designer").
- The Ge'ez font gallery (fonts.geez.org) catalogues Habesha Serif Distort
  as: *"Free download, no license given"* — manufacturer Type Habesha,
  designer Behailu Berento, download via t.me/type_habesha.
- TypeHabesha states generally that it has *"released many fonts free for
  personal and commercial use"* (LinkedIn), but no font-specific terms for
  Habesha Serif Distort were found. A general statement about "many fonts"
  does not license this one.

Decision until written permission exists — treat as **all rights reserved**:

1. The TTF is **removed from git tracking** (`design/.gitignore`) so it is
   not redistributed with this repo. The local file stays on this machine
   for `signet.pen` specimen/prototyping rendering only.
2. Do not embed Habesha Serif Distort in the shipped app/website, and do not
   use it in logo/brand assets intended for public distribution.
3. The Ge'ez display role keeps the `$font-ethiopic` slot in design
   exploration, but **production embedding is blocked** (see DESIGN.md §8).

To unblock — contact Behailu Berento / TypeHabesha (Telegram:
t.me/type_habesha; LinkedIn: TypeHabesha, Addis Ababa) and get terms in
writing. Suggested message:

> Hello, I'm building a webhook delivery product called Signet and would
> like to use Habesha Serif Distort for Ethiopic display text in the
> product UI and brand materials, including embedding it in the web app.
> Could you share your license terms for commercial web/app embedding?
> I'm happy to pay a license fee or credit TypeHabesha if you prefer.
> Thank you.

When/if a reply arrives: save it in `design/` (e.g.
`Habesha_Serif_LICENSE_GRANT.txt`), update this register and DESIGN.md §8,
and only then re-add the TTF to git if the granted terms allow
redistribution.

Fallback if permission is declined or unavailable: replace the Ge'ez
display role with an OFL-licensed Ethiopic serif (e.g. Noto Serif Ethiopic,
Google Fonts / OFL) and redo the display rows of the type specimen. That is
a product decision — not made here.

## Waldba Wookianos — notes

- Installed family name (verified from the TTF, 2026-12-10):
  `ዋልድባ - ውቂያኖስ Regular` (foundry RYT). The Pen variable
  `$font-ethiopic-ui` calls it "Weldba"; that is a Pen-internal label only —
  the font's own name is unchanged, as the OFL requires for unmodified use.
- Upstream: github.com/raeytype/waldba-font-collection (`OFL.txt`,
  `FONTLOG-Waldba-Wookianos.txt`). The copy in this folder,
  `Waldba_Wookianos_OFL.txt`, is byte-identical to upstream `OFL.txt`.
- Coverage: catalogue listings put the Modern Ge'ez completeness high
  (~97% in the Waldba build) but Ethiopic Unicode coverage is partial —
  test final Amharic strings glyph-by-glyph before shipping copy.
