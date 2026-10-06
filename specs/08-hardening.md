# Hardening: Responsive, 404, Latecomer and Accessibility

## Application Overview

Cross-cutting quality plan for Tiebreak (http://localhost:3101): responsive behaviour from 320px, the designed poll 404, latecomer/closed states, keyboard and focus, semantics and announcements, motion and resilience, and design-system invariants (F0/F10). Functional behaviour is covered by specs/01 to 07; this plan only checks what cuts across features. Sources: spec/core-requirements.md s10 and stretch 13, guidance/accessibility.md, docs/design_handoff_tiebreak/README.md (One tangerine moment, Focus, 12. 404, Accessibility), docs/FEATURES.md F0/F10.

Conventions. Fixtures come from tests/fixtures.ts: `creator` (signed-in Casey Tester), `seedPoll(spec)` (state open|expired|settled; options with votes, suggestedBy, suggestionStatus), `asVoter(pollId, token)`. Viewports are set with page.setViewportSize (320x640, 375x812, 768x1024, 1280x800). Overflow check: `document.documentElement.scrollWidth > window.innerWidth` must be false. Touch targets: getBoundingClientRect() width and height >= 44. Focus ring: computed outline-width 3px, outline-style solid, outline-color rgb(31,115,103) (teal). The `stubAvatars` auto fixture serves a local SVG for api.dicebear.com. Tangerine token values are read from packages/ui/src/styles/globals.css. Exclude the React Query devtools button, the Next.js dev-tools button and the `alert` route announcer from axe scans and from control-size sweeps (dev server only). Test files live under tests/hardening/<kebab-name>.spec.ts; known-gap files use the `known-gap-` prefix and their test NAME keeps the `[KNOWN GAP] ` prefix; a known-gap test asserts the SPEC (so it fails today) and its last expectation records current behaviour.

Axe dependency. Scenarios tagged AXE need `@axe-core/playwright` as a dev dependency, which is NOT installed yet (pnpm add -D @axe-core/playwright -w). Run with `.withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'])`, excluding the dev-tool widgets. Lighthouse-style checks belong to a production-build run, not the dev server.

Verification status. Verified live on the dev server at 320px: populated dashboard, creator poll page, vote page, /polls/new, /login, /signup, / (overflow, titles, skip link, control sizes), the poll 404 (copy, links, title, no skip link) and /nope. Everything else (dialogs, share step, race, reveal, latecomer states, reduced motion, avatar failure, axe, fonts, dark OS) is written from source and the handoff docs and must be confirmed when the tests are first run. Newly measured gaps beyond the brief: populated dashboard overflows at 320px (scrollWidth 459, header/main widen because card buttons are 367px wide); creator poll page /polls/<id> overflows at 320px (scrollWidth 344); on /polls/new the "Let voters suggest" toggle is 68x40 and "Cancel" is 48x23; the 404 page has no skip link; face buttons measured 32x32 at 320px.

## Test Scenarios

### 1. Responsive 320: guest and voter routes

**Seed:** `tests/seed.voter.spec.ts`

#### 1.1. Landing page has no horizontal scroll at 320 and 375

**File:** `tests/hardening/overflow-landing.spec.ts`

**Steps:**
  1. Fixture state: none (anonymous). Set viewport 320x640 and open /. Evaluate scrollWidth > innerWidth. Repeat at 375x812.
    - expect: No horizontal overflow at either width
    - expect: Hero heading, CTAs and sections remain fully visible

#### 1.2. Login and signup have no horizontal scroll at 320

**File:** `tests/hardening/overflow-auth.spec.ts`

**Steps:**
  1. Fixture state: none. At 320x640 open /login, measure overflow, then open /signup and measure.
    - expect: No horizontal overflow on either route (measured 308 and 305 px at 320 viewport)
    - expect: Google button and heading fit the viewport

#### 1.3. Guest dashboard has no horizontal scroll at 320

**File:** `tests/hardening/overflow-guest-dashboard.spec.ts`

**Steps:**
  1. Fixture state: none. At 320x640 open /dashboard?guest=1 and measure overflow.
    - expect: No horizontal overflow
    - expect: Empty or guest state and its call to action are fully visible

#### 1.4. Vote ballot has no horizontal scroll at 320 and 375

**File:** `tests/hardening/overflow-ballot.spec.ts`

**Steps:**
  1. Fixture state: seedPoll open poll with 3 options. At 320x640 then 375x812 open its /p/<id> and measure overflow.
    - expect: No horizontal overflow at either width
    - expect: Name field, faces, colour swatches, options and cast button reachable by scrolling vertically only

#### 1.5. Confirm dialog, suggest dialog and post-vote race fit at 320 and 375 without overflow

**File:** `tests/hardening/overflow-voter-flow.spec.ts`

**Steps:**
  1. Fixture state: seedPoll open poll with suggestions enabled. At 320x568 fill a name, pick a face, colour and option, press the cast button; measure overflow with the confirm dialog open.
    - expect: Confirm dialog has no horizontal overflow
  2. Confirm the vote, measure overflow on the post-vote race. Repeat at 375x812.
    - expect: Race has no horizontal overflow at either width
  3. In a fresh page open the suggest dialog from the ballot and measure overflow.
    - expect: Suggest dialog has no horizontal overflow

#### 1.6. Settled reveal has no horizontal scroll at 320 and 375

**File:** `tests/hardening/overflow-reveal.spec.ts`

**Steps:**
  1. Fixture state: seedPoll state settled with votes spread across options. Open /p/<id> at 320x640 then 375x812 and measure overflow.
    - expect: No horizontal overflow
    - expect: Winner card, rows and crew strip are fully visible

#### 1.7. Poll 404 and framework 404 do not overflow at 320

**File:** `tests/hardening/overflow-404.spec.ts`

**Steps:**
  1. Fixture state: none. At 320x640 open /p/does-not-exist and wait up to 10s for the heading This poll isn’t here.; measure overflow.
    - expect: No horizontal overflow (measured 305 px)
    - expect: Both buttons and the retention note are visible

### 2. Responsive 320: creator routes

**Seed:** `tests/seed.spec.ts`

#### 2.1. Populated dashboard has no horizontal scroll at 320

**File:** `tests/hardening/overflow-dashboard.spec.ts`

**Steps:**
  1. Fixture state: creator on /dashboard with an open poll with votes and a pending suggestion. Set 320x640 and measure overflow; repeat at 375x812, 768x1024 and 1280x800.
    - expect: No horizontal overflow at any width
    - expect: Card actions View live results and Copy link fit inside the card

#### 2.2. Create poll form has no horizontal scroll at 320

**File:** `tests/hardening/overflow-new-poll-form.spec.ts`

**Steps:**
  1. Fixture state: creator. At 320x640 open /polls/new and measure overflow; add options until 10 exist and measure again.
    - expect: No horizontal overflow
    - expect: Create button reachable by vertical scroll

#### 2.3. Creator poll page open and settled has no horizontal scroll at 320

**File:** `tests/hardening/overflow-creator-view.spec.ts`

**Steps:**
  1. Fixture state: creator-owned open poll (creatorId: creator.id) with votes and a pending suggestion. At 320x640 open /polls/<id> and measure overflow.
    - expect: No horizontal overflow (live measurement: 344 px, see known gaps)
  2. Press End voting and confirm, wait for the settled view, measure overflow.
    - expect: Settled creator view has no horizontal overflow

### 3. Reflow and touch targets

**Seed:** `tests/seed.voter.spec.ts`

#### 3.1. Long title, unbroken word and 10 long options reflow on the ballot

**File:** `tests/hardening/reflow-ballot.spec.ts`

**Steps:**
  1. Fixture state: seedPoll with a 15-word title, one option label of a 60-character unbroken string, and 10 options with ~40-character labels. Open /p/<id> at 320x640.
    - expect: No horizontal overflow
    - expect: Title wraps; the 60-character word wraps or breaks inside its container
    - expect: No option label is clipped (element scrollWidth <= clientWidth)

#### 3.2. Long content reflows on the post-vote race

**File:** `tests/hardening/reflow-race.spec.ts`

**Steps:**
  1. Fixture state: same long poll as above with votes on the long options. At 320px vote and reach the race.
    - expect: No horizontal overflow
    - expect: Long labels and counts are readable and rows do not collide

#### 3.3. Long content reflows on the settled reveal

**File:** `tests/hardening/reflow-reveal.spec.ts`

**Steps:**
  1. Fixture state: long poll with state settled and votes. Open /p/<id> at 320px.
    - expect: No horizontal overflow
    - expect: Winner card text wraps without clipping

#### 3.4. Primary cast button stays reachable while scrolling a 10-option ballot at 320x568

**File:** `tests/hardening/cast-button-reachable.spec.ts`

**Steps:**
  1. Fixture state: open poll with 10 options. At 320x568 open the ballot, fill the name and select an option, then scroll to the bottom and back to the top.
    - expect: Cast button is visible in the viewport at some scroll position and enabled once the form is valid
    - expect: Button is fully on screen (not under a sticky bar or cut off)

#### 3.5. Touch targets on the ballot are at least 44x44 at 375px

**File:** `tests/hardening/touch-targets-ballot-375.spec.ts`

**Steps:**
  1. Fixture state: open poll. At 375x812 measure every visible button, link, radio and checkbox control on the ballot (excluding dev tools).
    - expect: Faces, colour swatches, option rows, cast button and Suggest control are each >= 44x44

#### 3.6. Touch targets in dialogs, race and reveal are at least 44x44 at 320 and 375

**File:** `tests/hardening/touch-targets-flow.spec.ts`

**Steps:**
  1. Fixture state: open poll. At 320 then 375 open the confirm dialog, the suggest dialog, then reach the race; measure each interactive control.
    - expect: Every button and link is >= 44x44
  2. Fixture state: settled poll. Measure controls on the reveal.
    - expect: Every control is >= 44x44

#### 3.7. Confirm, suggest and reopen dialogs fit a 320x568 viewport

**File:** `tests/hardening/dialogs-fit-320.spec.ts`

**Steps:**
  1. Fixture state: open poll. At 320x568 open the confirm vote dialog and compare each button bounding box with the viewport; scroll inside the dialog if needed.
    - expect: Dialog height <= viewport or scrolls internally
    - expect: All buttons can be reached and pressed
  2. Open the suggest dialog and repeat.
    - expect: Input and Send/Cancel buttons reachable

#### 3.8. Vote page remains usable at 400% zoom equivalent and 200% text size

**File:** `tests/hardening/zoom-and-text-scale.spec.ts`

**Steps:**
  1. Fixture state: open poll. Set viewport 320x640 (equals 1280px at 400% zoom) and open the ballot; complete name, face, colour, option and cast.
    - expect: Whole flow is completable with vertical scrolling only
  2. Set `document.documentElement.style.fontSize = '32px'` (200% of 16px) on the ballot.
    - expect: Labels, buttons and headings scale (computed font sizes in rem-based units grow)
    - expect: No text is clipped (scrollWidth <= clientWidth, no fixed-height overflow:hidden truncation) and no horizontal overflow at 1280px

### 4. Missing poll 404

**Seed:** `tests/seed.voter.spec.ts`

#### 4.1. Unknown poll id shows the designed 404

**File:** `tests/hardening/poll-404-designed.spec.ts`

**Steps:**
  1. Fixture state: none. Open /p/does-not-exist and wait up to 10s (retries delay the 404).
    - expect: Large 404 mark visible
    - expect: Heading This poll isn’t here. is visible
    - expect: Explanatory copy and retention note visible
    - expect: Try as guest links to /dashboard?guest=1
    - expect: Back to Tiebreak links to /
    - expect: Wordmark link goes to /
    - expect: URL remains /p/does-not-exist (no redirect to /login)
    - expect: No toast, no ballot, no stale poll data

#### 4.2. 404 uses no tangerine colour

**File:** `tests/hardening/poll-404-no-tangerine.spec.ts`

**Steps:**
  1. Fixture state: none. On the 404 read the tangerine token values from packages/ui/src/styles/globals.css. Collect computed color, background-color, border-color and fill of all links, buttons and badges.
    - expect: None equals a tangerine token (live: Try as guest background is rgb(255,251,242), cream)

#### 4.3. 404 works at 320 and is keyboard navigable with an h1

**File:** `tests/hardening/poll-404-a11y.spec.ts`

**Steps:**
  1. Fixture state: none. At 320x640 open /p/does-not-exist, wait for the heading.
    - expect: Exactly one h1 reading This poll isn’t here.; exactly one main; no overflow
  2. Press Tab repeatedly.
    - expect: Focus visits wordmark, Try as guest, Back to Tiebreak in a logical order with a 3px teal outline
    - expect: Enter on Try as guest navigates to /dashboard?guest=1

#### 4.4. 500 from the poll query shows neither the 404 nor a blank page

**File:** `tests/hardening/poll-500-not-404.spec.ts`

**Steps:**
  1. Fixture state: open seeded poll. Route the poll tRPC endpoint to respond HTTP 500 and open /p/<id>.
    - expect: Designed 404 is never shown
    - expect: Page is not blank: an error toast or error message appears
    - expect: Reloading with the route removed shows the ballot

#### 4.5. Slow poll API shows a named loading state

**File:** `tests/hardening/poll-loading-state.spec.ts`

**Steps:**
  1. Fixture state: open seeded poll. Delay the poll tRPC response by 3s and open /p/<id>.
    - expect: A named loading state (text or aria-label such as Loading) is visible while waiting
    - expect: Ballot replaces it when the response arrives

### 5. Latecomer and closed states

**Seed:** `tests/seed.voter.spec.ts`

#### 5.1. First-time visitor to a settled poll sees the reveal and cannot vote

**File:** `tests/hardening/latecomer-settled.spec.ts`

**Steps:**
  1. Fixture state: seedPoll state settled with votes, no asVoter. Open /p/<id>.
    - expect: Reveal visible with You didn’t vote this time.
    - expect: No ballot, no cast button, no way to vote or suggest

#### 5.2. First-time visitor to an expired-while-away poll gets the reveal

**File:** `tests/hardening/latecomer-expired.spec.ts`

**Steps:**
  1. Fixture state: seedPoll state expired. Open /p/<id>.
    - expect: Poll auto-settles on read; reveal with You didn’t vote this time. is shown
    - expect: No ballot

#### 5.3. Visitor who opened the ballot while open then reloads after settle gets the reveal

**File:** `tests/hardening/latecomer-reload-after-settle.spec.ts`

**Steps:**
  1. Fixture state: seedPoll open with closesInMs about 5000. Open the ballot, wait past the deadline, reload.
    - expect: Reveal is shown, not a broken or stale ballot
    - expect: You didn’t vote this time. appears

#### 5.4. Voter who already voted returns after close and sees the reveal with You

**File:** `tests/hardening/returning-voter-settled.spec.ts`

**Steps:**
  1. Fixture state: seedPoll state settled with named backers; use asVoter(poll.id, poll.voters[0].token). Open /p/<id>.
    - expect: Reveal shows the voter’s row marked You
    - expect: No You didn’t vote this time. message

### 6. Creator links and closed states

**Seed:** `tests/seed.spec.ts`

#### 6.1. Creator opens a settled poll and sees the reveal with creator actions

**File:** `tests/hardening/creator-settled-view.spec.ts`

**Steps:**
  1. Fixture state: creator-owned poll state settled. Open /polls/<id>.
    - expect: Settled reveal is shown with creator actions (e.g. Reopen / share)
    - expect: No End voting button

#### 6.2. Creator link to another owner’s or unknown poll shows This poll is missing.

**File:** `tests/hardening/creator-link-not-owner.spec.ts`

**Steps:**
  1. Fixture state: creator signed in; seedPoll with creatorId null and a distinct title. Open /polls/<id>, then /polls/00000000-0000-0000-0000-000000000000.
    - expect: Each shows This poll is missing.
    - expect: Seeded title, options and votes do not appear anywhere in the DOM

#### 6.3. Signed-out creator link redirects to /login

**File:** `tests/hardening/creator-link-signed-out.spec.ts`

**Steps:**
  1. Fixture state: seedPoll with creatorId null, new browser context without the creator cookie. Open /polls/<id>.
    - expect: Redirected to /login
    - expect: No poll data visible

### 7. Keyboard and focus: voter

**Seed:** `tests/seed.voter.spec.ts`

#### 7.1. Voter completes the whole flow by keyboard only

**File:** `tests/hardening/keyboard-voter-journey.spec.ts`

**Steps:**
  1. Fixture state: open poll. Load /p/<id>. Using only Tab, Shift+Tab, arrows, Space and Enter reach the skip link, name field, a face, a colour, an option, the cast button, confirm, and the receipt.
    - expect: Order is logical (top to bottom)
    - expect: Every stop shows a visible focus indicator
    - expect: Confirm dialog traps focus while open and returns focus on Escape
    - expect: Receipt reached; no keyboard trap outside dialogs

#### 7.2. Focus ring is the 3px teal outline on voter controls

**File:** `tests/hardening/focus-ring-voter.spec.ts`

**Steps:**
  1. Fixture state: open poll. Tab to the name input, a face, a colour, an option, the cast button and the Suggest link.
    - expect: Computed outline-width 3px, outline-style solid, outline-color rgb(31,115,103) on each

#### 7.3. Skip link on the vote page moves focus to main

**File:** `tests/hardening/skip-link-vote.spec.ts`

**Steps:**
  1. Fixture state: open poll. Press Tab once and activate the Skip to content link.
    - expect: Skip link becomes visible on focus
    - expect: URL hash #main-content and the next Tab lands inside main

#### 7.4. Skip link on landing and create form works

**File:** `tests/hardening/skip-link-landing.spec.ts`

**Steps:**
  1. Fixture state: none. Press Tab on / and activate the skip link.
    - expect: Focus/scroll moves to main

#### 7.5. Suggest dialog is keyboard operable

**File:** `tests/hardening/keyboard-suggest-dialog.spec.ts`

**Steps:**
  1. Fixture state: open poll with suggestions enabled. Tab to Suggest and press Enter, type a label, Tab to submit; reopen and press Escape.
    - expect: Focus moves into the dialog and is trapped
    - expect: Escape closes it and returns focus to the trigger

### 8. Keyboard and focus: creator

**Seed:** `tests/seed.spec.ts`

#### 8.1. Creator completes dashboard to share step by keyboard

**File:** `tests/hardening/keyboard-creator-create.spec.ts`

**Steps:**
  1. Fixture state: creator on /dashboard. Tab to New poll, press Enter, fill question and options by keyboard, submit, then Tab to Copy link on the share step and press Enter.
    - expect: Every stop has a visible focus indicator
    - expect: Share step reached and copy confirmation announced

#### 8.2. Creator moderates a suggestion and ends voting by keyboard

**File:** `tests/hardening/keyboard-creator-moderate.spec.ts`

**Steps:**
  1. Fixture state: creator-owned open poll with a pending suggestion. On /polls/<id> Tab to Approve and Decline, activate one, then Tab to End voting and confirm, then open the reopen dialog.
    - expect: All controls reachable in logical order with a visible 3px teal focus ring
    - expect: Dialogs trap focus and Escape restores focus

#### 8.3. Focus ring on dashboard and creator page controls

**File:** `tests/hardening/focus-ring-creator.spec.ts`

**Steps:**
  1. Fixture state: creator seed. Tab through wordmark, New poll, account button, View live results on /dashboard; Approve, Decline, End voting on /polls/<id>.
    - expect: Each focused control has outline 3px solid rgb(31,115,103) (live: wordmark on dashboard confirmed)

#### 8.4. Skip link on dashboard works

**File:** `tests/hardening/skip-link-dashboard.spec.ts`

**Steps:**
  1. Fixture state: creator on /dashboard. Press Tab until Skip to content is focused and activate it.
    - expect: Focus moves to #main-content; the next Tab lands on the first control in main

### 9. Semantics and announcements

**Seed:** `tests/seed.voter.spec.ts`

#### 9.1. Page structure: one main, one h1, ordered headings, lang en

**File:** `tests/hardening/page-structure.spec.ts`

**Steps:**
  1. Fixture state: open poll plus a settled poll. Visit /, /login, /signup, /dashboard?guest=1, /p/<open>, the post-vote race, /p/<settled>, /p/does-not-exist. On each count main and h1, list heading levels, read html lang.
    - expect: Exactly one main and one h1 per page
    - expect: No skipped heading levels
    - expect: lang is en

#### 9.2. Document titles are unique and descriptive on public routes

**File:** `tests/hardening/document-titles.spec.ts`

**Steps:**
  1. Fixture state: open poll. Collect document.title for /, /dashboard?guest=1, /polls/new redirect target, /p/<id>.
    - expect: Titles are distinct from one another and describe the page
    - expect: Vote page title shows the poll title, not the raw id (live: raw id, see known gaps)

#### 9.3. Race has at most one polite live region and status uses role=status

**File:** `tests/hardening/live-regions.spec.ts`

**Steps:**
  1. Fixture state: open poll. After voting count [aria-live=polite] and [role=status] elements on the race and read their text.
    - expect: At most one polite live region carries race news
    - expect: Transient messages use role=status; error messages use role=alert and are linked to fields by aria-describedby

#### 9.4. Decorative graphics hidden and meaning not conveyed by colour alone

**File:** `tests/hardening/non-colour-meaning.spec.ts`

**Steps:**
  1. Fixture state: settled poll with a tie, then one with a single winner; open reveal. Also open an open poll ballot and select an option.
    - expect: Avatars and decorative images have alt="" or aria-hidden=true
    - expect: Open vs settled has a text label
    - expect: Selected option has a text or checked-state indicator, not only colour
    - expect: Winner vs tie shown with words

#### 9.5. Axe scan on voter routes and states (AXE)

**File:** `tests/hardening/axe-voter.spec.ts`

**Steps:**
  1. Requires @axe-core/playwright (not installed). Fixture state: open and settled polls. Scan /, /login, /signup, /dashboard?guest=1, /p/<open>, with confirm dialog open, suggest dialog open, post-vote race, /p/<settled>, /p/does-not-exist. Exclude dev-tool widgets.
    - expect: Zero violations with WCAG 2.2 A/AA tags on each route/state (one test.step per route so failures are specific)

#### 9.6. Contrast on tangerine leader card and teal selected options

**File:** `tests/hardening/contrast-key-pairs.spec.ts`

**Steps:**
  1. Fixture state: open poll with votes. On the race read computed text and background colours of the tangerine leader card; on the ballot select an option and read text and background of the teal selected row.
    - expect: Contrast ratio is >= 4.5:1 for normal text and >= 3:1 for large text on both pairs

### 10. Semantics: creator

**Seed:** `tests/seed.spec.ts`

#### 10.1. Creator pages have one main and one h1 with ordered headings

**File:** `tests/hardening/page-structure-creator.spec.ts`

**Steps:**
  1. Fixture state: creator seed. Inspect /dashboard, /polls/new, share step, /polls/<id> open and settled.
    - expect: One main, one h1, no skipped levels (dashboard h1 then h2 verified live), lang en

#### 10.2. Axe scan on creator routes and states (AXE)

**File:** `tests/hardening/axe-creator.spec.ts`

**Steps:**
  1. Requires @axe-core/playwright (not installed). Scan /dashboard, /polls/new, share step, /polls/<id> open, /polls/<id> settled, reopen dialog. Exclude dev tools.
    - expect: Zero WCAG 2.2 A/AA violations per route/state

### 11. Motion and resilience

**Seed:** `tests/seed.voter.spec.ts`

#### 11.1. Reduced motion disables reveal, reorder and width animations

**File:** `tests/hardening/reduced-motion.spec.ts`

**Steps:**
  1. Fixture state: settled poll, then open poll with votes. Emulate prefers-reduced-motion: reduce; open reveal; also vote and watch the race.
    - expect: No reveal entrance animation (getAnimations() empty or zero duration)
    - expect: Rows do not animate on reorder
    - expect: No width transition on result bars (computed transition-duration 0s)

#### 11.2. Avatars fall back to tinted circles when DiceBear is unreachable

**File:** `tests/hardening/avatar-fallback.spec.ts`

**Steps:**
  1. Fixture state: open poll with voters, a pending suggestion and a suggester. Abort route https://api.dicebear.com/** (override the stub) and open ballot, race and reveal.
    - expect: Faces, crew strip, suggester chips and backers each render a tinted circle
    - expect: No broken-image icon (img.naturalWidth > 0 or no visible img)

#### 11.3. Light theme forced when the OS prefers dark

**File:** `tests/hardening/forced-light-theme.spec.ts`

**Steps:**
  1. Fixture state: open poll. Emulate colorScheme dark, open /p/<id> and /.
    - expect: Body background is the cream token, text cocoa; color-scheme is light

#### 11.4. Brand fonts load

**File:** `tests/hardening/brand-fonts.spec.ts`

**Steps:**
  1. Fixture state: open poll. On /p/<id> read computed font-family of h1 and of body paragraphs; await document.fonts.ready.
    - expect: Headings use Gabarito, body uses Karla (live: body is Karla with fallback)
    - expect: document.fonts.check for both returns true

#### 11.5. One tangerine moment per screen (public screens)

**File:** `tests/hardening/one-tangerine-public.spec.ts`

**Steps:**
  1. Fixture state: open poll. On /, /login, /signup, the ballot and the post-vote race count visible elements whose background is the tangerine token.
    - expect: At most one tangerine-filled primary object per screen, matching the table in the handoff README (cast button on vote, leader card on race)

#### 11.6. Copy rule: no write-in or user-submitted anywhere

**File:** `tests/hardening/copy-rule.spec.ts`

**Steps:**
  1. Fixture state: open poll with an approved suggestion by Ada. Visit /, /login, /signup, /dashboard?guest=1, /p/<id>, race, /p/<settled>, 404; read innerText and aria-labels.
    - expect: Case-insensitive strings write-in and user-submitted never appear
    - expect: Suggestions are labelled Suggested by Ada

### 12. Design-system invariants: creator

**Seed:** `tests/seed.spec.ts`

#### 12.1. One tangerine moment on dashboard and create screens

**File:** `tests/hardening/one-tangerine-creator.spec.ts`

**Steps:**
  1. Fixture state: creator seed. On /dashboard and /polls/new count tangerine-filled visible objects.
    - expect: At most one on each (New poll on dashboard, Create on the form); the empty first-run dashboard cannot be created from fixtures and is planned from source only

### 13. Slow and failing dashboard API

**Seed:** `tests/seed.spec.ts`

#### 13.1. Dashboard shows a named loading state and survives a 500

**File:** `tests/hardening/dashboard-loading-and-error.spec.ts`

**Steps:**
  1. Fixture state: creator seed. Delay the dashboard tRPC list call by 3s and open /dashboard.
    - expect: Named loading state (visible text or aria-label) while waiting
  2. Return HTTP 500 for that call and reload.
    - expect: Error toast or message appears; page is not blank; no uncaught exception that blanks the app

### 14. Known gaps

**Seed:** `tests/seed.spec.ts`

#### 14.1. [KNOWN GAP] Share step overflows horizontally at 320px

**File:** `tests/hardening/known-gap-share-step-overflow.spec.ts`

**Steps:**
  1. Fixture state: creator. At 320x640 create a poll via /polls/new and reach the share step.
    - expect: Spec: no horizontal overflow; the URL pill truncates
    - expect: Today: scrollWidth is about 708 px because the URL pill never truncates

#### 14.2. [KNOWN GAP] Populated dashboard overflows horizontally at 320px

**File:** `tests/hardening/known-gap-dashboard-overflow.spec.ts`

**Steps:**
  1. Fixture state: creator seed. At 320x640 open /dashboard.
    - expect: Spec: no horizontal overflow
    - expect: Today: scrollWidth is 459 px with the account name 'Casey Tester'. The header row (wordmark, 'New poll', account-name button) does not shrink or wrap, so the overflow grows with the length of the creator's name

#### 14.3. [KNOWN GAP] Creator poll page overflows horizontally at 320px

**File:** `tests/hardening/known-gap-creator-view-overflow.spec.ts`

**Steps:**
  1. Fixture state: creator seed with creator-owned poll. At 320x640 open /polls/<id>.
    - expect: Spec: no horizontal overflow
    - expect: Today: scrollWidth is 344 px, caused by the leftover scaffold header row (Home, Dashboard, account-name button)

#### 14.4. [KNOWN GAP] Create form controls below 44px at 320px

**File:** `tests/hardening/known-gap-new-poll-touch-targets.spec.ts`

**Steps:**
  1. Fixture state: creator. At 320x640 open /polls/new and measure the Let voters suggest toggle and Cancel.
    - expect: Spec: both at least 44x44
    - expect: Today: toggle 68x40 and Cancel 48x23

#### 14.5. [KNOWN GAP] Unknown non-poll route shows framework 404 under scaffold header

**File:** `tests/hardening/known-gap-nope-route.spec.ts`

**Steps:**
  1. Fixture state: creator (signed in). Open /nope, and open /polls/<id> of an owned poll.
    - expect: Spec: designed 404 on /nope, and no scaffold header on /polls/<id>
    - expect: Today: /nope shows Next.js default 404 This page could not be found. (HTTP 404) under a leftover Home / Dashboard header; the same header tops /polls/<id>

#### 14.6. [KNOWN GAP] Skip link missing on several pages

**File:** `tests/hardening/known-gap-skip-link-missing.spec.ts`

**Steps:**
  1. Fixture state: creator seed. Look for a skip link (a[href^="#main"]) on /login, /signup, /dashboard?guest=1, the post-vote race, the settled reveal, /polls/<id> and /p/does-not-exist.
    - expect: Spec: Skip to content present and working on each page with repeated chrome
    - expect: Today: missing on all of these (present on /, /dashboard, /polls/new and the open ballot)

#### 14.7. [KNOWN GAP] Page titles are generic or show raw ids

**File:** `tests/hardening/known-gap-page-titles.spec.ts`

**Steps:**
  1. Fixture state: creator seed. Collect titles for /login, /signup, share step, /polls/<id>, reveal, /p/<id>.
    - expect: Spec: unique descriptive titles with the poll name
    - expect: Today: /login and /signup are Tiebreak — settle it with the crew; creator page is Your poll · Tiebreak; vote page is Cast your vote · <raw id> · Tiebreak

#### 14.8. [KNOWN GAP] Poll 404 appears only after a long unlabelled empty loading state

**File:** `tests/hardening/known-gap-poll-404-delay.spec.ts`

**Steps:**
  1. Fixture state: none. Open /p/does-not-exist and sample the page every second for 10s.
    - expect: Spec: a named loading state, then the 404 promptly with a matching title
    - expect: Today: several seconds of an unlabelled empty state, then the 404; the title stays Cast your vote · does-not-exist · Tiebreak

#### 14.9. [KNOWN GAP] Face buttons are below 44px on narrow viewports

**File:** `tests/hardening/known-gap-face-buttons.spec.ts`

**Steps:**
  1. Fixture state: seedPoll open (no sign-in needed). At 320x640 measure the six Face buttons on /p/<id>.
    - expect: Spec: each at least 44x44
    - expect: Today: 32x32 at 320 px (below about 380 px wide)

#### 14.10. [KNOWN GAP] Vote-page validation messages cannot be reached

**File:** `tests/hardening/known-gap-validation-unreachable.spec.ts`

**Steps:**
  1. Fixture state: seedPoll open. On the ballot leave name or option empty and try to press the cast button.
    - expect: Spec: errors with role=alert tied to fields and focus moved to the first invalid field
    - expect: Today: the cast button is disabled until the form is valid, so no error is ever shown

#### 14.11. [KNOWN GAP] Dev-tool widgets present in the page

**File:** `tests/hardening/known-gap-dev-widgets.spec.ts`

**Steps:**
  1. Fixture state: creator seed. Query buttons named Open Tanstack query devtools and Open Next.js Dev Tools, and the route announcer alert.
    - expect: Spec: no non-app controls in the page
    - expect: Today: both widgets are present on the dev server; exclude them from axe and size sweeps and run Lighthouse-style checks on a production build
