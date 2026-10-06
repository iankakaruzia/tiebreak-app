# Creator Dashboard

## Application Overview

E2E plan for the signed-in creator dashboard at /dashboard of Tiebreak. Covers the first-run empty state, triage layout (Needs you / Still open / Settled), poll card meta, navigation, auto-settling of expired polls on read, creator isolation, loading and error states, and 320px responsiveness. Tests use the `creator` and `seedPoll` fixtures from tests/fixtures.ts: `creator` signs in as "Casey Tester" with no polls; `seedPoll` accepts state (open|expired|settled), closesInMs, options (votes, suggestedBy, suggestionStatus) and creatorId (pass creator.id to own it). Every scenario starts from a fresh creator and states the seeded fixture. Seeded polls without creatorId are unowned and must never appear. Tests import { test, expect } from "../fixtures". Settled cards, the disabled Copy link and the leftover scaffold header are documented gaps, prefixed [KNOWN GAP].

## Test Scenarios

### 1. First run

**Seed:** `tests/seed.spec.ts`

#### 1.1. Empty dashboard shows designed first-run experience

**File:** `tests/dashboard/first-run-empty.spec.ts`

**Steps:**
  1. Fixture: creator owns 0 polls (no seedPoll calls). Go to /dashboard.
    - expect: Heading level 1 'Call it for the crew.' is visible
    - expect: Eyebrow text "Casey Tester's polls" is visible
    - expect: Text 'Ask a question, share one link, watch the votes land live. Nobody sees who backed what until you close it.' is visible
  2. Inspect the actions and instructions.
    - expect: Exactly one 'New poll' link inside main (header also has a 'New poll' link outside main)
    - expect: 'Takes about a minute' is visible
    - expect: An ordered list has 3 items: 'Write the question and a few options', 'Send the link — no accounts, no app', "Close it when you're ready and the board opens up"
  3. Inspect for populated content.
    - expect: No 'Needs you', 'Still open' or 'Settled' headings
    - expect: No 'N open · M settled' counts line
    - expect: No article elements and no 'Closing soonest' text (no fabricated data)
    - expect: Header nav 'Dashboard' still shows 'My polls' and 'Closed'

#### 1.2. First-run New poll action opens poll creation

**File:** `tests/dashboard/first-run-new-poll.spec.ts`

**Steps:**
  1. Fixture: creator owns 0 polls. Go to /dashboard and click the 'New poll' link in main.
    - expect: URL becomes /polls/new
  2. Go back and click the header 'New poll' link.
    - expect: URL is /polls/new again

#### 1.3. First-run illustration is decorative and hidden on narrow screens

**File:** `tests/dashboard/first-run-illustration.spec.ts`

**Steps:**
  1. Fixture: creator owns 0 polls. At 1280px wide load /dashboard.
    - expect: Element data-testid='empty-dashboard-illustration' is visible and has aria-hidden='true'
    - expect: It exposes no text, links or buttons to the accessibility tree
  2. Resize to 600px wide.
    - expect: The illustration is hidden; the heading and New poll link remain visible

### 2. Triage

**Seed:** `tests/seed.spec.ts`

#### 2.1. Populated dashboard shows heading and counts line

**File:** `tests/dashboard/triage-heading-counts.spec.ts`

**Steps:**
  1. Fixture: creator owns 3 open polls closing in 1h, 5h, 2 days and 2 settled polls. Go to /dashboard.
    - expect: Heading level 1 "Casey Tester's polls" is visible
    - expect: Counts line reads '3 open · 2 settled'
    - expect: First-run heading 'Call it for the crew.' is absent

#### 2.2. Needs you features the poll closing soonest, not newest or most voted

**File:** `tests/dashboard/triage-featured-soonest.spec.ts`

**Steps:**
  1. Fixture: creator owns open poll 'Late' closing in 2 days with 9 votes (seeded last), open poll 'Soon' closing in 1h with 0 votes (seeded first), open poll 'Mid' closing in 5h with 3 votes. Go to /dashboard.
    - expect: Region labelled 'Needs you' contains an article with heading 'Soon'
    - expect: That article shows an 'Open' pill and a 'Closing soonest' pill
    - expect: 'Soon' is not repeated under 'Still open'
  2. Inspect the featured card actions.
    - expect: Link 'View live results' has href /polls/<Soon id>
    - expect: 'Late' and 'Mid' are not in the Needs you region

#### 2.3. Still open lists remaining open polls ordered by closing time

**File:** `tests/dashboard/triage-still-open-order.spec.ts`

**Steps:**
  1. Fixture: creator owns 4 open polls seeded in shuffled order, closing in 3 days (D), 1h (A), 2 days (C), 5h (B). Go to /dashboard.
    - expect: Needs you shows A
    - expect: 'Still open' h2 lists exactly B, C, D in that order (5h, 2 days, 3 days)

#### 2.4. Settled polls appear under Settled section

**File:** `tests/dashboard/triage-settled-section.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll closing in 1h and 2 settled polls 'Done A' and 'Done B'. Go to /dashboard.
    - expect: Heading 'Settled' is visible with 'Done A' and 'Done B' under it
    - expect: Neither settled poll appears under 'Needs you' or 'Still open'
    - expect: 'Still open' heading is absent (only one open poll, it is featured)

#### 2.5. Only settled polls: no Needs you section

**File:** `tests/dashboard/triage-only-settled.spec.ts`

**Steps:**
  1. Fixture: creator owns 2 settled polls and 0 open polls. Go to /dashboard.
    - expect: Counts line reads '0 open · 2 settled'
    - expect: No 'Needs you' heading, no 'Closing soonest' text, no 'Still open' heading
    - expect: 'Settled' heading lists both polls
    - expect: Page is not the first-run empty state

#### 2.6. Only open polls: no Settled section

**File:** `tests/dashboard/triage-only-open.spec.ts`

**Steps:**
  1. Fixture: creator owns 3 open polls closing in 1h, 5h, 2 days and 0 settled polls. Go to /dashboard.
    - expect: Counts line reads '3 open · 0 settled'
    - expect: 'Needs you' and 'Still open' are visible
    - expect: No visible 'Settled' heading (a screen-reader-only 'No settled polls' note exists)
  2. Click header 'Closed' link (viewport 1280px).
    - expect: URL hash becomes #settled; page does not error

#### 2.7. Boundary: exactly one open poll has no Still open section

**File:** `tests/dashboard/triage-single-open.spec.ts`

**Steps:**
  1. Fixture: creator owns exactly 1 open poll closing in 1h and nothing else. Go to /dashboard.
    - expect: Counts line reads '1 open · 0 settled'
    - expect: Needs you card shows the poll; no 'Still open' heading; no duplicate card

### 3. Poll cards

**Seed:** `tests/seed.spec.ts`

#### 3.1. Open and settled cards are distinguishable by text, not colour

**File:** `tests/dashboard/cards-open-vs-settled-text.spec.ts`

**Steps:**
  1. Fixture: creator owns 2 open polls closing in 1h and 5h and 1 settled poll whose Tacos option has 3 votes and Ramen 1. Go to /dashboard.
    - expect: Featured and Still open cards each show an 'Open' pill
    - expect: Settled card shows a 'Settled' pill, the line 'Tacos won' and '4 votes'
    - expect: Settled card has no 'Open' pill and no closing label like 'Closes ...'
    - expect: Open cards show a 'Closes ...' label and no result line

#### 3.2. Settled result line: winner, tie and no votes

**File:** `tests/dashboard/cards-settled-results.spec.ts`

**Steps:**
  1. Fixture: creator owns 3 settled polls: 'W' (Tacos 3, Ramen 1), 'T' (Tacos 2, Ramen 2), 'N' (no votes). Go to /dashboard.
    - expect: Card W shows 'Tacos won' and '4 votes'
    - expect: Card T shows 'Tied' and '4 votes'
    - expect: Card N shows 'No votes yet' and '0 votes'

#### 3.3. Vote count singular and plural

**File:** `tests/dashboard/cards-vote-count-plural.spec.ts`

**Steps:**
  1. Fixture: creator owns open polls with 0, 1 and 2 votes (closing in 1h, 5h, 2 days) and settled polls with 1 and 2 votes. Go to /dashboard.
    - expect: Texts '0 votes', '1 vote' and '2 votes' appear on open cards
    - expect: Settled cards show '1 vote' (not '1 votes') and '2 votes'

#### 3.4. Closing label: today, tomorrow and weekday

**File:** `tests/dashboard/cards-closing-label.spec.ts`

**Steps:**
  1. Fixture: creator owns open polls closing in 1h, in about 30h and in 4 days. Compute expected labels in the test with the same local-day logic (note: 1h may fall tomorrow if run near midnight, so freeze the clock with page.clock or derive expected day offset from the date). Go to /dashboard.
    - expect: Soonest poll reads 'Closes today at <h:mm AM/PM>' (or 'Closes tomorrow at ...' when local midnight falls in between)
    - expect: 30h poll reads 'Closes tomorrow at ...' or 'Closes <weekday> at ...' per the calendar day offset
    - expect: 4-day poll reads 'Closes <full weekday name> at <time>'

#### 3.5. Pending suggestion badge singular, plural and absent

**File:** `tests/dashboard/cards-pending-suggestions.spec.ts`

**Steps:**
  1. Fixture: creator owns 3 open polls closing in 1h, 5h, 2 days with 1, 2 and 0 pending suggestions (options with suggestedBy and suggestionStatus 'pending'). Go to /dashboard.
    - expect: Featured card shows '1 suggestion waiting'
    - expect: Second card shows '2 suggestions waiting'
    - expect: Third card shows no 'waiting' badge

#### 3.6. Approved and declined suggestions do not count as waiting

**File:** `tests/dashboard/cards-suggestion-statuses.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll with one approved, one declined and one pending suggested option. Go to /dashboard.
    - expect: Badge reads '1 suggestion waiting'
  2. Boundary fixture: a new creator owns an open poll with only approved and declined suggestions.
    - expect: No 'suggestion waiting' / 'suggestions waiting' badge is shown

#### 3.7. Votes on pending options are not counted

**File:** `tests/dashboard/cards-pending-votes-excluded.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll with Tacos 2 votes, Ramen 1 vote and a pending suggestion 'Sushi' (suggestedBy 'Ada') carrying 4 votes. Go to /dashboard.
    - expect: Card shows '3 votes' (not '7 votes')
    - expect: Badge '1 suggestion waiting' is shown
  2. Boundary fixture: settled poll where only a pending option has votes.
    - expect: Settled card shows 'No votes yet' and '0 votes'

### 4. Navigation

**Seed:** `tests/seed.spec.ts`

#### 4.1. View live results and open-card titles go to the creator poll page

**File:** `tests/dashboard/nav-poll-links.spec.ts`

**Steps:**
  1. Fixture: creator owns 2 open polls closing in 1h and 5h. Go to /dashboard and click 'View live results'.
    - expect: URL is /polls/<soonest poll id>
  2. Go back and click the title link of the card under 'Still open'.
    - expect: URL is /polls/<second poll id>

#### 4.2. Header navigation: New poll, My polls, user menu

**File:** `tests/dashboard/nav-header.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll. Go to /dashboard at 1280px.
    - expect: Banner contains link 'Tiebreak home' (href /), navigation 'Dashboard' with 'My polls' (aria-current=page, href /dashboard) and 'Closed' (href #settled), link 'New poll' (href /polls/new), and a button named 'Casey Tester'
  2. Click the 'Casey Tester' button.
    - expect: Menu shows 'My Account', the creator email and 'Sign Out'
  3. Press Escape, then click 'New poll'.
    - expect: URL is /polls/new

#### 4.3. Closed link jumps to the settled section

**File:** `tests/dashboard/nav-closed-anchor.spec.ts`

**Steps:**
  1. Fixture: creator owns 6 open polls and 3 settled polls (enough to need scrolling at 800px height). Go to /dashboard at 1280x800.
    - expect: 'Settled' heading is initially below the fold
  2. Click 'Closed' in the Dashboard navigation.
    - expect: URL hash is #settled and the 'Settled' heading is scrolled into the viewport

#### 4.4. Skip link moves focus to main content

**File:** `tests/dashboard/nav-skip-link.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll. Go to /dashboard and press Tab until focus lands on 'Skip to content' (it appears visually on focus).
    - expect: Link 'Skip to content' with href #main-content is visible when focused
  2. Press Enter.
    - expect: URL hash is #main-content and main (id main-content) is in view

#### 4.5. Unauthenticated visitor is redirected to login

**File:** `tests/dashboard/nav-unauthenticated.spec.ts`

**Steps:**
  1. Fixture: none; use a context without the creator cookie. Go to /dashboard.
    - expect: URL becomes /login
    - expect: No creator polls or counts line are visible

#### 4.6. [KNOWN GAP] Settled poll cards are not links

**File:** `tests/dashboard/gap-settled-card-not-link.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll and 1 settled poll 'Done' with votes. Go to /dashboard.
    - expect: SPEC: the settled card title is a link to /polls/<id> so the creator can see the result and use Reopen
    - expect: TODAY: the 'Done' title is plain text inside an h3; no link or button exists inside the settled card, so there is no route from the dashboard to a settled poll

#### 4.7. [KNOWN GAP] Featured Copy link button is permanently disabled

**File:** `tests/dashboard/gap-copy-link-disabled.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll. Go to /dashboard and inspect the 'Copy link' button in the Needs you card.
    - expect: SPEC: the button is enabled; clicking copies the poll share URL (/p/<id>) and a status message announces 'Link copied'
    - expect: TODAY: the button 'Copy link' is disabled, nothing is copied and no 'Link copied' status appears

#### 4.8. [KNOWN GAP] Creator poll page keeps scaffold header after View live results

**File:** `tests/dashboard/gap-poll-page-scaffold-header.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll. Go to /dashboard and click 'View live results'.
    - expect: SPEC: the poll page shows the dashboard header (Tiebreak home, My polls, Closed, New poll, user menu)
    - expect: TODAY: the page shows the leftover scaffold header with links 'Home' and 'Dashboard', a user-menu button and an hr, and no 'My polls' navigation

### 5. Lifecycle on read

**Seed:** `tests/seed.spec.ts`

#### 5.1. Expired open poll is settled on load with its result

**File:** `tests/dashboard/lifecycle-expired-settles.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 poll in state 'expired' (still status open, deadline passed 1 minute ago; Tacos 3 votes, Ramen 1) and 1 open poll closing in 1h. Go to /dashboard.
    - expect: Counts line reads '1 open · 1 settled'
    - expect: Expired poll appears under 'Settled' with 'Settled' pill, 'Tacos won' and '4 votes'
    - expect: Open poll is the featured 'Needs you' card
    - expect: Expired poll is not under 'Needs you' or 'Still open'
  2. Reload the page.
    - expect: Result is unchanged (settling persisted)

#### 5.2. Only expired polls leave no Needs you section

**File:** `tests/dashboard/lifecycle-all-expired.spec.ts`

**Steps:**
  1. Fixture: creator owns 2 polls in state 'expired', one with no votes. Go to /dashboard.
    - expect: Counts line reads '0 open · 2 settled'
    - expect: No 'Needs you' section
    - expect: Cards show their results, one is 'No votes yet'

### 6. Isolation and errors

**Seed:** `tests/seed.spec.ts`

#### 6.1. Other creators' and unowned polls never appear

**File:** `tests/dashboard/isolation-ownership.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll 'Mine'. Also seed poll 'Theirs' with creatorId of another user id (or a random uuid-like unmatched value allowed by the schema), 'Orphan open' with creatorId omitted (null), and 'Orphan settled' with creatorId omitted. Go to /dashboard.
    - expect: Counts line reads '1 open · 0 settled'
    - expect: 'Mine' is featured
    - expect: 'Theirs', 'Orphan open' and 'Orphan settled' appear nowhere on the page

#### 6.2. Loading skeleton has an accessible name

**File:** `tests/dashboard/states-loading.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll. Intercept /api/trpc/dashboard* and delay the response by about 3 seconds, then go to /dashboard.
    - expect: A main landmark named 'Loading your polls' is visible while pending
    - expect: The poll title is not yet visible
  2. Wait for the delayed response.
    - expect: The loading main is replaced by the dashboard with the poll shown

#### 6.3. Dashboard query failure shows alert

**File:** `tests/dashboard/states-error.spec.ts`

**Steps:**
  1. Fixture: creator owns 1 open poll. Intercept /api/trpc/dashboard* with a 500 JSON error and go to /dashboard.
    - expect: An element with role alert reads 'Your polls could not load. Try again.'
    - expect: No counts line, no poll cards, and not the first-run empty state ('Call it for the crew.' absent)

### 7. Responsive

**Seed:** `tests/seed.spec.ts`

#### 7.1. 320px: no horizontal scroll, nav collapses, cards stack

**File:** `tests/dashboard/responsive-320.spec.ts`

**Steps:**
  1. Fixture: creator owns 3 open polls (one with a 15-word title and 2 pending suggestions) and 2 settled polls. Set viewport 320x700 and go to /dashboard.
    - expect: document.documentElement.scrollWidth <= clientWidth (no horizontal scroll)
    - expect: Navigation 'Dashboard' (My polls / Closed) is not visible
    - expect: Header 'New poll', 'Tiebreak home' and the user menu button remain visible
    - expect: Open and settled cards are a single column: each card's left x is equal and tops increase
    - expect: Featured card's 'View live results' is fully inside the viewport

#### 7.2. 320px first-run empty state fits

**File:** `tests/dashboard/responsive-320-empty.spec.ts`

**Steps:**
  1. Fixture: creator owns 0 polls. Set viewport 320x700 and go to /dashboard.
    - expect: No horizontal scroll
    - expect: Heading 'Call it for the crew.', 'New poll' link and the three steps are visible and not clipped
    - expect: Illustration is hidden

#### 7.3. Wide viewport lays Still open and Settled cards in two columns

**File:** `tests/dashboard/responsive-wide-grid.spec.ts`

**Steps:**
  1. Fixture: creator owns 4 open polls and 2 settled polls. Set viewport 1280x800 and go to /dashboard.
    - expect: Cards in 'Still open' sit side by side (two with equal top, different left)
    - expect: Navigation 'Dashboard' is visible with 'My polls' and 'Closed'
