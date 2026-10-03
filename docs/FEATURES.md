# Tiebreak board

Now: **F9 Close and reveal**
Next: F10 Hardening
Blocked: none

Board = status. Spec = behavior. Handoff = pixels.

## Locked

- Visual SoT: `docs/design_handoff_tiebreak/README.md` and the `.dc.html` prototypes. PNGs are review-only.
- Behavior SoT: `spec/` plus `data/README.md` (derive counts from votes).
- Auth: Google OAuth only via Better Auth `socialProviders.google`. Official Google mark on the tangerine-deep “Continue with Google” button. No email/password, no other providers. Screens 02, 03.
- Stance: Social Race — after voting, the voter sees the same honest race as the creator; attribution is withheld server-side until settle.
- Reopen: confirmation plus a new closing datetime, default 24 hours from now.
- Live updates: polling. Differentiator 1 (push) is out of scope.
- Copy: “Suggested by X”, never “write-in”.
- `tiebreak.test` is mock display only.

WCAG 2.2 AA applies to every slice. Differentiators stay off this board.

## Core

- [x] **F0 Design system**
  Spec: tokens · Screens: —
  Notes: Port `starter/tokens.css` and handoff tokens into `packages/ui`. Gabarito + Karla, paper grain, wordmark, pill buttons, 3px teal focus.

- [x] **F1 Google auth**
  Spec: C2 · Screens: 02, 03
  Notes: Better Auth Google only; remove email/password; official G mark. Sessions persist. `/dashboard` protected. Vote URLs never require auth. Logout.

- [x] **F2 Schema and seed**
  Spec: technical-requirements · Screens: —
  Notes: Polls / options / votes. `open` → `settled` → reopened. Seed from `data/sample-polls.json`; shift timestamps relative to now.

- [x] **F3 Landing and guest**
  Spec: C1 · Screens: 01
  Notes: Public landing matches screen 01; “Try as guest” is the tangerine object and opens Morgan’s read-only seeded dashboard. No fake testimonials.

- [x] **F4 Dashboard**
  Spec: C3, DC3 · Screens: 04, 05
  Notes: Empty first-run (“Call it for the crew.”) vs populated triage. Featured = closing soonest. Pending-suggestion counts. Settled cards visually distinct. Empty first run focuses solely on New poll; ghost cards teach the shape without fabricated data.

- [x] **F5 Create and share**
  Spec: C4 · Screens: 06
  Notes: Sub-minute form, real origin-based share URL, in-page share state, truncated link, Copy link + `role="status"`.

- [x] **F6 Vote and confirm**
  Spec: C5 · Screens: 07, 08
  Notes: Phone-first identity + ballot + sticky CTA + confirm dialog. Casual voter token. Votes final.

- [x] **F7 Suggest and moderate**
  Spec: C6, C7 · Screens: suggest dialog, 10 bubble
  Notes: “Add it” joins at 0 votes. Decline has undo. Owner-only at `/polls/[pollId]`; one pending suggestion per voter.

- [x] **F8 Live race**
  Spec: C8, DC1 · Screens: 09, 10
  Notes: Honest viz (ticks, relative bars, counts beside percents, ties in words). Creator dock vs voter race. Polling + one polite live region. Ticks up to 20 voters, a share-of-total meter from 21. Latecomer stance decided; F9 builds it. “End voting” lands with F9.

- [ ] **F9 Close and reveal**
  Spec: C9, DC2 · Screens: 11, 12
  Notes: Auto-close at UTC deadline (evaluate on read). End voting / reopen. Attribution only when settled. Copy result ≠ Copy link. Tie is butter, no crown.

- [ ] **F10 Hardening**
  Spec: C10, S13 404 · Screens: 14
  Notes: 320px pass, latecomer, missing poll, no tangerine on 404.

## Stretch (parked)

- [ ] **S11** Saved voter identity
- [ ] **S12** Lifecycle and 30-day retention
- [ ] **S13** Remaining resilience (failed-cast recovery, local DiceBear fallback)
- [ ] **S14** Dark reveal — screen 13
