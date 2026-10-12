# Tiebreak bug board

Now: —
Next: —
Blocked: none

Board = status. Spec = expected behavior. Plans = repro steps.

## Locked

- Source: the e2e planning pass of 2026-10-06 (code review plus the `playwright-test-planner` runs). Index and coverage map in `specs/README.md`.
- Repro: each bug has a `[KNOWN GAP]` scenario in the plan named on its line. Those are generated as `test.fixme`; a bug is done when its scenario passes with the `fixme` removed.
- Evidence: **live** means it was seen in the running app. **source** means it was read from the code and still needs a first run.
- Expected behavior comes from `spec/` and `guidance/accessibility.md`, not from this board.
- Check the box when fixed. Product questions at the bottom are decisions, not bugs.

## Behavior

- [ ] **B1 Pick-up-to-N polls vote as single choice**
  Slice: F5, F6 · Spec: C4, C5 · Plan: 03, 04 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/vote-page.tsx`, `castVote` in `packages/api/src/polls.ts`
  Notes: The create form offers "Pick up to N", but the ballot renders radios under "Pick one" and the server takes one `optionId` and rejects a second vote. Seeded `birthday-brunch` (`maxChoices: 2`) is affected.

- [ ] **B2 No route from the dashboard to a settled poll**
  Slice: F4, F9 · Spec: C3, C9 · Plan: 02, 07 · Evidence: live
  Where: `apps/web/src/app/dashboard/dashboard-view.tsx` (`PollCard`)
  Notes: Settled cards are not links, so the reveal and Reopen are reachable only by typing the URL.

- [ ] **B3 Featured card "Copy link" is permanently disabled**
  Slice: F4 · Spec: C3 · Plan: 02 · Evidence: live
  Where: `apps/web/src/app/dashboard/dashboard-view.tsx`
  Notes: Should copy the poll's share URL and announce "Link copied".

- [ ] **B4 Guest mode is a static list**
  Slice: F3 · Spec: C1 · Plan: 01 · Evidence: live
  Where: `apps/web/src/app/dashboard/guest-dashboard.tsx`
  Notes: Cards have no links and no closing times. A guest cannot open the live poll, a settled result, or the pending suggestion, which the spec says they should experience.

- [ ] **B5 Vote-page validation messages are unreachable**
  Slice: F6 · Spec: C5 · Plan: 04, 08 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/vote-page.tsx`
  Notes: The cast button is disabled until a name and an option exist, and the name field sits outside both forms so Enter does nothing. "Add a name…" and "Pick an option…" with focus on the first invalid field can never fire.

- [ ] **B6 Unknown poll link sits on an empty loading state before the 404**
  Slice: F10 · Spec: S13 · Plan: 04, 08 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/vote-page.tsx`, `apps/web/src/utils/trpc.ts`
  Notes: The query retries a NOT_FOUND for several seconds while showing an unlabelled blank `main`. The designed 404 appears only afterwards.

- [ ] **B7 "1 votes" on the reveal**
  Slice: F9 · Spec: C9 · Plan: 07 · Evidence: live (tie), source (winner)
  Where: `apps/web/src/race/settled-reveal.tsx`
  Notes: "Tied at 1 votes each.", "1 votes · 50%", and the winner card's "N votes · won by M" do not singularise.

- [ ] **B8 Declining a suggestion cannot be undone after a reload**
  Slice: F7 · Spec: C7 · Plan: 05 · Evidence: source
  Where: `apps/web/src/app/polls/[pollId]/creator-poll.tsx`
  Notes: The decline receipt and its Undo live only in component state. After a reload or navigation the declined suggestion cannot be restored from the UI.

- [ ] **B9 A declined voter gets no feedback**
  Slice: F7 · Spec: C6, C7 · Plan: 05 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/suggestion-entry.tsx`, `getVotePage` in `packages/api/src/polls.ts`
  Notes: Their "waiting on <creator>" message disappears on the next load and the suggest button returns, with nothing said.

- [ ] **B10 Long backer lists are not summarised**
  Slice: F9 · Spec: C9 · Plan: 07 · Evidence: source
  Where: `apps/web/src/race/settled-reveal.tsx` (`Attribution`)
  Notes: Spec wording is "Priya, Ada, Kai + 2 more backed it". Every backer is rendered as a chip.

- [ ] **B11 Seeded sample polls copy a mock link**
  Slice: F9, F2 · Spec: C9 · Plan: 07 · Evidence: source
  Where: `buildSettledReveal` in `packages/api/src/race.ts`, `packages/db/src/seed-data.ts`
  Notes: The reveal's Copy link and Copy result use the stored `shareUrl` (`tiebreak.test/p/…`). The open creator view builds the link from the real origin, so the two disagree for fixture polls.

- [ ] **B12 "Voting ended" is never announced**
  Slice: F9 · Spec: C9 · Plan: 07 · Evidence: source
  Where: `apps/web/src/app/polls/[pollId]/creator-poll.tsx`
  Notes: The status is set after the refetch has already swapped the page to the reveal, which does not render that status region.

- [ ] **B13 Failed background refresh raises a raw error toast**
  Slice: F8 · Spec: C8 · Plan: 06 · Evidence: source
  Where: `apps/web/src/utils/trpc.ts` (`QueryCache.onError`)
  Notes: A single failed 5-second poll shows the tRPC error message with a "retry" action over a race that is still valid.

- [ ] **B14 Voter name has no length limit on cast**
  Slice: F6 · Spec: technical-requirements · Plan: 04 · Evidence: live
  Where: `castVoteInput` in `packages/api/src/polls.ts`
  Notes: A 500-character name is accepted. Suggestions cap the name at 60.

- [ ] **B15 Double-clicking "Yes, cast it" sends the cast twice**
  Slice: F6 · Spec: technical-requirements · Plan: 04 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/vote-page.tsx` (`submitVote`)
  Notes: One batch carries two `castVote` calls. The server keeps one and the UI shows the receipt, so no double count, but the confirm button is not guarded while pending.

- [ ] **B16 "Try as guest" on the auth screens goes to the landing page**
  Slice: F1, F3 · Spec: C1 · Plan: 01 · Evidence: live
  Where: `apps/web/src/components/auth-screen.tsx`
  Notes: Links to `/` instead of `/dashboard?guest=1`.

- [ ] **B17 Share step is silent when the clipboard write fails**
  Slice: F5 · Spec: C4 · Plan: 03 · Evidence: source
  Where: `apps/web/src/app/polls/new/create-poll.tsx` (`ShareState.copyLink`)
  Notes: Sets an empty status. Every other Copy action in the app announces a fallback message.

- [ ] **B18 Approved suggestions show no credit on the ballot**
  Slice: F7 · Spec: C6 · Plan: 05 · Evidence: live
  Where: `getVotePage` in `packages/api/src/polls.ts`, `vote-page.tsx`
  Notes: "Suggested by <name>" appears in the race and reveal only. The ballot response does not carry `suggestedBy`.

## Layout at 320px

- [ ] **B19 Share step overflows horizontally**
  Slice: F5, F10 · Spec: C10 · Plan: 03, 08 · Evidence: live
  Where: `apps/web/src/app/polls/new/create-poll.tsx` (`ShareState`)
  Notes: `scrollWidth` about 708px in a 320px viewport on a short title. The URL pill never truncates.

- [x] **B20 Populated dashboard overflows horizontally**
  Slice: F4, F10 · Spec: C10 · Plan: 08 · Evidence: live
  Where: `apps/web/src/components/header.tsx`, `user-menu.tsx`
  Notes: `scrollWidth` 459px with the account name "Casey Tester". The header row (wordmark, New poll, account-name button) does not shrink or wrap, so it grows with the name.

- [x] **B21 Creator poll page overflows horizontally**
  Slice: F8, F10 · Spec: C10 · Plan: 08 · Evidence: live
  Where: `apps/web/src/components/header.tsx` (fallback header)
  Notes: `scrollWidth` 344px, caused by the scaffold header row. Likely fixed together with B24. Under mobile emulation the layout viewport widens to 352px instead, and the settled view's buttons never hold still for a tap at 320px.

- [ ] **B22 Face buttons are below the 44px touch target**
  Slice: F6, F10 · Spec: C10, accessibility · Plan: 04, 08 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/vote-page.tsx` (`grid-cols-6`)
  Notes: 32px at 320px wide, 43.5px at 375px, 49.7px at 412px.

- [ ] **B23 Create-form controls below 44px**
  Slice: F5, F10 · Spec: C10, accessibility · Plan: 08 · Evidence: live
  Where: `apps/web/src/app/polls/new/create-poll.tsx`
  Notes: The suggestions switch is 68×40 and the "Cancel" link is 48×23. Inline links on `/login` and `/signup` are about 18px tall.

## Chrome, titles, skip links

- [x] **B24 Leftover scaffold header on creator poll pages and unknown routes**
  Slice: F0, F8, F10 · Spec: C10, S13 · Plan: 01, 02, 06, 08 · Evidence: live
  Where: `apps/web/src/components/header.tsx`; no `apps/web/src/app/not-found.tsx`
  Notes: `/polls/<id>` and any unknown route fall through to a "Home / Dashboard" bar. Unknown routes also get the framework's default 404 instead of the designed one.

- [x] **B25 Skip link missing on several screens**
  Slice: F10 · Spec: accessibility · Plan: 01, 07, 08 · Evidence: live
  Where: `auth-screen.tsx`, `guest-dashboard.tsx`, `voter-race.tsx`, `settled-reveal.tsx`, `creator-poll.tsx`, `missing-poll.tsx`
  Notes: Present on the landing page, dashboard, create form and ballot. The auth screens also use `id="main"` where the rest use `main-content`.

- [x] **B26 Page titles are generic or show a raw id**
  Slice: F10 · Spec: accessibility · Plan: 01, 04, 06, 07, 08 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/page.tsx`, `polls/[pollId]/page.tsx`, `login/page.tsx`, `signup/page.tsx`
  Notes: The vote page reads "Cast your vote · <uuid> · Tiebreak". `/login`, `/signup`, the share step, the creator poll page, the reveal and the poll 404 have no specific title.

- [x] **B27 Create page shows a placeholder account avatar**
  Slice: F5 · Spec: C4 · Plan: 03 · Evidence: source
  Where: `apps/web/src/app/polls/new/create-poll.tsx`
  Notes: A fixed "Your account" DiceBear image rather than the signed-in creator. Cancel is the only way back to the dashboard.

- [ ] **B28 Landing footer links are placeholders**
  Slice: F3 · Spec: C1 · Plan: 01 · Evidence: live
  Where: `apps/web/src/app/page.tsx`
  Notes: Privacy, Terms and Contact all point to `#main-content`.

- [ ] **B29 "Closed" nav has no visible target, and is hidden on phones**
  Slice: F4 · Spec: C3 · Plan: 02 · Evidence: live (link), source (breakpoint)
  Where: `apps/web/src/components/header.tsx`, `dashboard-view.tsx`
  Notes: With no settled polls `#settled` is a screen-reader-only span, so the click does nothing visible. Below the `sm` breakpoint both nav items disappear with no menu in their place.

- [x] **B34 No header or user menu on the new poll page**
  Slice: F5, F1 · Spec: C2, C4 · Plan: 01 · Evidence: live
  Where: `apps/web/src/components/header.tsx`, `apps/web/src/app/polls/new/create-poll.tsx`
  Notes: `Header` returns nothing on `/polls/new`. The page draws its own "Poll creation" nav with the wordmark and a static "Your account" avatar (DiceBear seed `You`, not the signed-in user) that opens nothing. A creator there cannot sign out or see which account they are in.

- [x] **B35 Create-page skip link does not focus main content**
  Slice: F5, F10 · Spec: accessibility · Plan: 03 · Evidence: live
  Where: `apps/web/src/app/polls/new/create-poll.tsx` (`#main-content`)
  Notes: Activating "Skip to content" scrolls to `#main-content` but leaves focus on the link because the main element is not programmatically focusable. The keyboard test cannot continue from the skip target as specified. The dashboard's `#main-content` has the same gap (plan 08, 8.4).

- [ ] **B36 Long vote ballots do not keep the cast button reachable**
  Slice: F6, F10 · Spec: C5, C10 · Plan: 04 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/vote-page.tsx`
  Notes: At 320×568 with 12 options, the cast button is below the viewport at the top, middle, and bottom scroll positions instead of remaining sticky.

- [ ] **B37 Confirmation dialog overflows horizontally at 320px**
  Slice: F6, F10 · Spec: C5, C10 · Plan: 04 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/vote-page.tsx`
  Notes: Opening the confirmation dialog at a 320px viewport produces about 19px of horizontal document overflow.

- [ ] **B38 Long unbroken option labels overflow the confirmation dialog**
  Slice: F6, F10 · Spec: C5, C10 · Plan: 04 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/vote-page.tsx`
  Notes: A 60-character unbroken option label makes the confirmation dialog overflow by about 500px instead of wrapping.

- [ ] **B39 Live race row reordering does not invoke the animation hook**
  Slice: F8, F10 · Spec: C8, Plan: 06 · Evidence: live
  Where: `apps/web/src/race/creator-poll.tsx`, live race row transitions
  Notes: With reduced motion disabled, two votes that reorder the live pack change the rows and widths but do not call `Element.prototype.animate` as required by the motion scenario.

- [ ] **B40 A single simulated live vote can be announced as an extra vote**
  Slice: F8 · Spec: C8, Plan: 06 · Evidence: live
  Where: `apps/web/src/race/creator-poll.tsx`, live race polling and announcer
  Notes: The announcement scenario seeded with 6 votes and one Detroit-style cast observed "4 of 8 votes" instead of the expected "4 of 7 votes", so the first live refresh can reflect an extra vote.

- [ ] **B41 Reveal overflows at 320px and 375px**
  Slice: F9, F10 · Spec: C9, C10 · Plan: 07 · Evidence: live
  Where: `apps/web/src/race/settled-reveal.tsx`
  Notes: On a 12-backer winner the card's `scrollWidth` is about 1100px, so `document.documentElement.scrollWidth` is 750px in both 320 and 375 viewports. A 60-character option label on the winner heading also refuses to wrap.

- [ ] **B42 Small text falls below AA contrast on tangerine and cream-deep**
  Slice: F5, F8, F9, F10 · Spec: accessibility, brand-kit · Plan: 08 · Evidence: live
  Where: `apps/web/src/race/leader-card.tsx` (voter variant), `apps/web/src/race/settled-reveal.tsx` (`SuggestedBy`, "Voting closed"), `apps/web/src/app/polls/new/create-poll.tsx` (`ShareState`)
  Notes: axe `color-contrast` and the computed pairs agree. The voter leader card puts its 13px count line ("3 of 5 votes · ahead by 1") and the 18px "%" on bare tangerine at 3.57:1; the creator variant uses the scrim. "Suggested by X" on the winner card is cocoa-soft on tangerine at 1.52:1. The "Voting closed" pill is cocoa-soft on cream-deep at 4.45:1. A 15px button on the share step is cream-bright on tangerine at 3.56:1.

- [ ] **B43 Long unbroken option labels overflow the ballot and the voter race at 320px**
  Slice: F6, F8, F10 · Spec: C5, C8, C10 · Plan: 08 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/vote-page.tsx` (option label), `apps/web/src/race/leader-card.tsx`
  Notes: With a 60-character label that has no spaces, the ballot's `scrollWidth` is about 595px in a 320px viewport and the title and other rows widen with it. On the race the leading heading is about 620px wide and the page overflows by 95px. Same missing word-break as B38 and B41.

- [ ] **B44 Long unbroken pending labels overflow the creator poll page at 320px**
  Slice: F7, F10 · Spec: C7, C10 · Plan: 05 · Evidence: live
  Where: `apps/web/src/app/polls/[pollId]/pending-suggestion.tsx`
  Notes: With an 80-character pending label that has no spaces, the creator poll page's `scrollWidth` is about 1014px in a 320px viewport, and under mobile emulation "Not this time" never holds still for a tap. Found while fixing B21. Same missing word-break as B38, B41 and B43.

## Minor

- [ ] **B30 Wrong error for an unknown suggestion id**
  Slice: F7 · Plan: 05 · Evidence: live
  Where: `moderateSuggestion` in `packages/api/src/suggestions.ts`
  Notes: The owner moderating a bogus option id gets "Poll not found".

- [ ] **B31 Suggest dialog keeps a stale error while editing**
  Slice: F7 · Plan: 05 · Evidence: live
  Where: `apps/web/src/app/p/[pollId]/suggestion-entry.tsx`
  Notes: "That one is already on the ballot." stays until close or the next send. The typed idea also survives Cancel and Escape.

- [ ] **B32 Default closing date is computed in UTC**
  Slice: F5 · Plan: 03 · Evidence: source
  Where: `tomorrow()` in `apps/web/src/app/polls/new/create-poll.tsx`
  Notes: `toISOString().slice(0, 10)` can be a day off local "tomorrow" far from UTC.

- [ ] **B33 Same new label from two voters at once can both land as pending**
  Slice: F7 · Plan: 05 · Evidence: source
  Where: `insertPendingSuggestion` in `packages/db/src/suggestions.ts`
  Notes: Already documented in the README as not race-proof. Listed so the decision to accept it is explicit.

## Product questions (not bugs)

- With zero votes, pack rows show "0%" beside "0 votes" while the leader card shows no percentage. Intended?
- A three-way tie reads "A and B and C finished level" on the page but "A, B, C" in the copied result. Pick one.
- Settled polls on the dashboard have no defined order. Most recently settled first?
- A signed-in creator can open `/login` and `/signup` and sees the normal screens. Redirect to the dashboard?
- A declined suggestion's label can be suggested again by anyone. Intended?

## Tooling follow-ups

- [ ] `.github/workflows/playwright.yml` needs the e2e secrets (`DATABASE_URL` for the Neon `e2e` branch, auth vars) before it can pass.
- [x] Install `@axe-core/playwright` for the accessibility scans in plan 08.
- [x] Generate tests from `specs/02…08` with the `playwright-test-generator` agent. Plan 01 is in `tests/landing-guest-auth/`.
