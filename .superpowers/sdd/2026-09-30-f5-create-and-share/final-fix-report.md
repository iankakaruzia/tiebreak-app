# F5 Final Fix Report

Date: 2026-09-30

## Findings Fixed

1. Server validation now rejects multi-pick polls with `maxChoices < 2`.
2. Create submission is guarded locally and disabled while pending, preventing duplicate Enter/click submissions.
3. Mutation failures keep the draft, expose a `role="alert"` recovery message, and provide a `Try again` action.
4. Share URLs use `BETTER_AUTH_URL` for non-local requests, while localhost, loopback, and subdomain-localhost development origins remain usable.
5. Share titles use `break-words` to prevent long unbroken text from overflowing narrow screens.
6. Share-state `Copy link` explicitly uses bright tangerine (`bg-tangerine`, `#E2542C`) rather than the form's deep tangerine.
7. The custom create/share shell now has a skip link targeting `#main-content`.

## TDD Evidence

- Initial API run: the new multi-pick `maxChoices: 1` test resolved instead of rejecting.
- Initial web run: the new skip-link, pending-submit, failure-recovery, and share-title/color tests failed; the origin test initially needed an isolated pure helper because importing the server context requires runtime database configuration.
- Focused green run: API `11/11`; web regression files `22/22`.

## Final Verification

- `pnpm test`: web `47/47`, API `11/11`.
- `pnpm check-types`: all 6 tasks successful.
- `pnpm exec biome check .`: clean.
- `git diff --check`: clean.

## Scope

Only F5 API validation, create/share behavior, trusted share-origin resolution, related tests, and this report were changed. Voting and later slices were not implemented.
