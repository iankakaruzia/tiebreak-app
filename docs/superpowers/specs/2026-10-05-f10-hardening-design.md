# F10 Hardening Design

## Scope

Implement exactly F10 Hardening: the 320px responsive pass, the missing-poll
404, and the settled-link latecomer path. Do not implement failed-cast
recovery, local DiceBear fallback, dark reveal, or any later slice.

Behavior is defined by C10, the 404 and latecomer portion of S13, and the
named guidance headings. Pixels are defined by screen 14 and the existing
mobile-first vote/reveal handoff values.

## Approved approach

Harden the existing routes and components in place. Preserve the current
shared settled reveal view model and route structure rather than introducing a
second latecomer page or a separate route-level rendering system.

- An open poll keeps the current mobile-first ballot and sticky primary CTA.
- A settled poll always renders `SettledRevealView`, including a voter with no
  recorded vote; that viewer sees `You didn’t vote this time.` and no ballot.
- A missing poll renders the screen-14 treatment:
  `This poll isn’t here.`, the specified explanatory copy, cream-outline
  `Try as guest`, `Back to Tiebreak`, and the settled-poll retention note.
  The heading has no butter offset, the screen has no tangerine, and it never
  requires authentication.
- Vote, reveal, and dashboard layouts must remain usable at 320px with no
  horizontal scrolling. Content may remain single-column; controls wrap or
  fill available width, and touch targets remain at least 44px.
- Existing 3px teal focus rings and reduced-motion behavior remain intact.

## Boundaries and testing

Keep missing-poll detection at the existing vote-page boundary unless the
current route/API contract requires a narrower change. Add regression coverage
for missing polls, settled latecomers, and the exact 404 copy/visual rules.
Preserve existing F9 reveal behavior and test the three screens at 320px in a
real browser, including a bad `/p/slug`.

The implementation plan must use failing tests first, make only the files
needed for this slice, update `docs/FEATURES.md` when complete, and document
any additional product/design decision in `README.md`.
