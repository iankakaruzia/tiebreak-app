# Landing, Guest Mode and Creator Auth

## Application Overview

E2E plan for Tiebreak's public front door and creator authentication: the landing page (/), the read-only guest dashboard (/dashboard?guest=1), the Log in and Sign up screens (Google-only), route protection for creator pages versus public vote links, and creator session behaviour. Google OAuth cannot complete headlessly, so sign-in scenarios stop at the request to /api/auth/sign-in/social (intercepted with page.route). Signed-in state comes from the `creator` fixture in tests/fixtures.ts (a fresh "Casey Tester" with a unique e2e-<uuid>@tiebreak.test email); signed-out state uses tests/seed.voter.spec.ts. Scenarios prefixed [KNOWN GAP] describe spec'd behaviour that the app does not yet implement. Guest dataset (data/sample-polls.json): Pizza night: what are we ordering? (open, 11 votes, 1 suggestion waiting, featured with "Closing soonest"), Friday film club: what are we watching? (open, 7), Birthday brunch: where are we booking? (open, 0), Meal out: which date works? (settled, 9), Lake weekend: which Airbnb? (settled, 5). Guest section headings: "Featured poll", "Still open", "Settled". Observed page titles: landing, login, signup and /nope "Tiebreak — settle it with the crew"; guest dashboard "Morgan's polls · Tiebreak"; signed-in dashboard "Dashboard · Tiebreak". Auth error texts verified live: access_denied "Google sign-in was cancelled."; state_mismatch (also state_invalid, state_not_found) "Google sign-in expired. Try again."; unknown code "Google sign-in could not be completed."; a 500 or aborted social sign-in request "Google sign-in could not start."

## Test Scenarios

### 1. Landing page

**Seed:** `tests/seed.voter.spec.ts`

#### 1.1. Landing shows headline, product explanation and page title

**File:** `tests/landing-guest-auth/landing-content.spec.ts`

**Steps:**
  1. Fixture state: no session (anonymous visitor). Navigate to /.
    - expect: Page title is "Tiebreak — settle it with the crew"
    - expect: A level-1 heading "Stop the group chat going in circles" is visible
    - expect: Intro text says Tiebreak turns "whatever works" into a decision: one link, one vote each, and a live race everybody can see
    - expect: Note "Guest mode opens a real sample poll. No account, nothing to install." is visible
  2. Inspect the footer.
    - expect: Footer text "Tiebreak — settle it with the crew" and a Footer navigation with Privacy, Terms, Contact links are present

#### 1.2. Landing explains how it works in three beats

**File:** `tests/landing-guest-auth/landing-how-it-works.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to / and locate the region named "How it works".
    - expect: An ordered list contains exactly three items
  2. Read each item.
    - expect: Item 1: heading "Share one link" with body about voters needing no account
    - expect: Item 2: heading "Vote with a face" with body "Pick a name, a face and an option. One vote each, and it’s final."
    - expect: Item 3: heading "Get a reveal" with body about the live race and who backed what opening when you close it
    - expect: Each beat title is a level-2 heading

#### 1.3. Landing has no fabricated testimonials, logos or press

**File:** `tests/landing-guest-auth/landing-no-fake-proof.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to / and read the full page text.
    - expect: No text matching /testimonial|as seen in|trusted by|featured in|\d+,?\d*\+? (users|teams|groups)/i
    - expect: No blockquote elements and no img elements other than decorative (aria-hidden) graphics
    - expect: The hero poll card is aria-hidden (decorative), so it is not exposed as content to assistive tech

#### 1.4. Both 'Try as guest' links open the guest dashboard

**File:** `tests/landing-guest-auth/landing-try-as-guest.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to / and count links named "Try as guest".
    - expect: Exactly two links exist (hero and the "Have a look around first" section), both with href /dashboard?guest=1
  2. Click the hero "Try as guest" link.
    - expect: URL becomes /dashboard?guest=1 and heading "Morgan's polls" is visible
  3. Go back to /, then click the second "Try as guest" link (in the "Guest mode" section).
    - expect: Same destination: /dashboard?guest=1 with "Morgan's polls"

#### 1.5. Landing log in and sign up links route correctly

**File:** `tests/landing-guest-auth/landing-auth-links.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to / and check the Primary navigation.
    - expect: Link "Log in" has href /login; link "Sign up" has href /signup
  2. Click nav "Log in".
    - expect: URL is /login and heading "Log in" is visible
  3. Return to / and click the hero "Sign up" link (the second "Sign up" link, next to "Try as guest").
    - expect: URL is /signup and heading "Sign up" is visible
  4. Return to / and confirm both "Sign up" links (nav and hero) have href /signup.
    - expect: Both link to /signup

#### 1.6. Landing skip link and keyboard order

**File:** `tests/landing-guest-auth/landing-skip-link.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to / and press Tab once.
    - expect: "Skip to main content" link receives focus and becomes visible (it is sr-only until focused), href #main-content
  2. Press Enter.
    - expect: URL hash becomes #main-content and focus/scroll moves to main
  3. Negative: reload and press Tab repeatedly through the nav.
    - expect: Focus order is skip link, Tiebreak wordmark, Log in, Sign up, Try as guest, Sign up; every focused link shows a visible focus indicator

#### 1.7. Landing has no horizontal overflow on a narrow viewport

**File:** `tests/landing-guest-auth/landing-mobile.spec.ts`

**Steps:**
  1. Fixture state: no session. Set viewport to 360x740 and navigate to /.
    - expect: document.documentElement.scrollWidth <= clientWidth
    - expect: Headline, both Try as guest links, and the three beats are visible and nothing is clipped

#### 1.8. [KNOWN GAP] Landing footer links Privacy, Terms and Contact lead to real destinations

**File:** `tests/landing-guest-auth/landing-footer-links.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to / and read the hrefs of the Footer navigation links Privacy, Terms and Contact.
    - expect: Spec/expectation: each link points to a distinct real page or mailto: target, so a visitor can find privacy, terms and contact information
    - expect: TODAY'S BEHAVIOUR: all three are anchors with href #main-content, so they only scroll to the top of main. Test is expected to fail until real destinations exist.

### 2. Guest dashboard

**Seed:** `tests/seed.voter.spec.ts`

#### 2.1. Guest dashboard is reachable without a session and has correct title

**File:** `tests/landing-guest-auth/guest-dashboard-access.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate directly to /dashboard?guest=1.
    - expect: No redirect: URL stays /dashboard?guest=1
    - expect: Page title is "Morgan's polls · Tiebreak"
    - expect: Eyebrow "Guest sample", h1 "Morgan's polls", and text "A read-only look at a crew mid-decision. Nothing here needs an account."
  2. Negative: navigate to /dashboard?guest=0 and /dashboard?guest=true.
    - expect: Both redirect to /login (only guest=1 enables guest mode)

#### 2.2. Guest dashboard features the poll closing soonest

**File:** `tests/landing-guest-auth/guest-featured-poll.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard?guest=1 and find the "Featured poll" section.
    - expect: It contains one card: badge "Open", badge "Closing soonest", heading "Pizza night: what are we ordering?", "11 votes", "Voting is open", and "1 suggestion waiting"
  2. Count "Closing soonest" badges on the page.
    - expect: Exactly one, and it is on the Pizza night card (verified live)

#### 2.3. Guest dashboard separates open and settled polls

**File:** `tests/landing-guest-auth/guest-sections.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard?guest=1.
    - expect: Section headings, in order: "Featured poll", "Still open", "Settled"
    - expect: "Still open" has cards "Friday film club: what are we watching?" and "Birthday brunch: where are we booking?" (each "Voting is open")
    - expect: "Settled" has cards "Meal out: which date works?" and "Lake weekend: which Airbnb?" (each badge "Settled", text "Result settled")
    - expect: Total of 5 article cards; no settled poll appears under Still open and vice versa
  2. Compare computed styles of an open card and a settled card.
    - expect: Settled cards use a different background and border colour (cream-deep / faint border) than open cards (card background, cocoa border)

#### 2.4. Guest dashboard shows correct vote counts and singular/plural

**File:** `tests/landing-guest-auth/guest-vote-counts.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard?guest=1.
    - expect: Pizza night "11 votes" (the pending suggestion's votes are excluded), Friday film club "7 votes", Birthday brunch "0 votes", Meal out "9 votes", Lake weekend "5 votes"

#### 2.5. Guest dashboard flags the pending suggestion only on pizza night

**File:** `tests/landing-guest-auth/guest-pending-suggestion.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard?guest=1.
    - expect: Exactly one "1 suggestion waiting" indicator, inside the Pizza night card
    - expect: No other card shows a suggestion indicator

#### 2.6. Guest dashboard is read-only

**File:** `tests/landing-guest-auth/guest-read-only.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard?guest=1 and list all buttons and links.
    - expect: No "New poll" link, no link to /polls/new
    - expect: No Approve/Decline/Copy link/Close poll/Delete buttons or any form fields
    - expect: The only link in the page body is "Back to Tiebreak" (href /)

#### 2.7. Guest dashboard 'Back to Tiebreak' returns to landing

**File:** `tests/landing-guest-auth/guest-back-link.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard?guest=1 and click "Back to Tiebreak".
    - expect: URL becomes / and heading "Stop the group chat going in circles" is visible

#### 2.8. Signed-in creator visiting the guest URL sees Morgan's sample, not their own polls

**File:** `tests/landing-guest-auth/guest-url-while-signed-in.spec.ts`

**Steps:**
  1. Fixture state: use seed.spec.ts (signed-in `creator` fixture) plus seedPoll({creatorId: creator.id, title: "Casey's private poll"}). Navigate to /dashboard?guest=1.
    - expect: h1 is "Morgan's polls" with "Guest sample" eyebrow
    - expect: "Casey's private poll" and "Casey Tester" do not appear anywhere on the page
  2. Navigate to /dashboard.
    - expect: h1 is "Casey Tester's polls" and "Casey's private poll" is listed (confirms the creator session was untouched)

#### 2.9. [KNOWN GAP] Guest can open a live poll, a settled result and the pending suggestion

**File:** `tests/landing-guest-auth/guest-explore-polls.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard?guest=1 and click the Pizza night card (or a "View live results"-style link on it).
    - expect: Spec (core-requirements section 1): the guest experiences a live poll, with options and vote tallies
  2. Go back and open a settled poll (Meal out: which date works?).
    - expect: Spec: a settled result/reveal is shown
  3. Go back and look for a way to see Pizza night's pending suggestion.
    - expect: Spec: the pending suggestion is viewable
    - expect: TODAY'S BEHAVIOUR: guest cards are static articles with no links or buttons, so none of these three experiences can be reached; the guest dashboard is a read-only list only. Test is expected to fail until implemented.

#### 2.10. [KNOWN GAP] Guest poll cards show when each open poll closes

**File:** `tests/landing-guest-auth/guest-closing-time.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard?guest=1 and read the Pizza night (featured, "Closing soonest") card.
    - expect: Expectation (matches the signed-in dashboard, which shows e.g. "Closes tomorrow at 7:44 PM"): the card shows a close time that justifies the "Closing soonest" badge
    - expect: TODAY'S BEHAVIOUR: open cards only say "Voting is open" with no close time, for the featured card and the other open polls. Test is expected to fail until implemented.

#### 2.11. [KNOWN GAP] Guest dashboard has a skip link

**File:** `tests/landing-guest-auth/guest-skip-link.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard?guest=1 and press Tab once.
    - expect: Per guidance/accessibility.md: first focusable element is a "Skip to content" style link that targets the main landmark (as on / and the signed-in dashboard)
    - expect: TODAY'S BEHAVIOUR: no skip link exists (page text contains no "skip to"); the first Tab stop is "Back to Tiebreak". Test is expected to fail until implemented.

### 3. Auth screens

**Seed:** `tests/seed.voter.spec.ts`

#### 3.1. Login screen content

**File:** `tests/landing-guest-auth/login-content.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /login.
    - expect: h1 "Log in"
    - expect: Intro "Pick up where you left off — your open polls are still counting."
    - expect: Scope text "Use the same Google account you signed up with. There’s no password to forget."
    - expect: Prompt "New here?" with link "Sign up" (href /signup); top-right nav link "Sign up" also /signup
    - expect: Note "Only here to vote? You don’t need to log in — open the link the group chat sent you."

#### 3.2. Signup screen content differs from login

**File:** `tests/landing-guest-auth/signup-content.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /signup.
    - expect: h1 "Sign up"
    - expect: Intro "An account is for making polls. The crew you send the link to never needs one."
    - expect: Scope "We use your Google account for sign-in only — your name and email. Tiebreak never posts anywhere or reads your contacts."
    - expect: Prompt "Already have an account?" with link "Log in" (href /login); top nav link "Log in" also /login
    - expect: Note "Only here to vote? You don’t need this page — open the link the group chat sent you."

#### 3.3. Auth screens offer only a single Google button and no credential fields

**File:** `tests/landing-guest-auth/auth-google-only.spec.ts`

**Steps:**
  1. Fixture state: no session. For each of /login and /signup, query getByRole('button', {name: 'Continue with Google'}).
    - expect: Exactly one such button, enabled, with accessible name "Continue with Google" (icon is aria-hidden)
  2. Count input, textbox and password elements, and buttons/links mentioning other providers (Apple, GitHub, Facebook, Microsoft, email).
    - expect: Zero input elements and no other provider buttons on either screen (ignore dev-tools buttons)

#### 3.4. Switch links navigate between login and signup

**File:** `tests/landing-guest-auth/auth-switch-links.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /login and click the in-card "Sign up" link.
    - expect: URL is /signup, h1 "Sign up"
  2. Click the in-card "Log in" link.
    - expect: URL is /login, h1 "Log in"
  3. Click the top-right nav link, then the "tiebreak" wordmark link.
    - expect: Nav link switches screens; wordmark navigates to / (landing)

#### 3.5. Continue with Google shows busy state and calls the social sign-in endpoint

**File:** `tests/landing-guest-auth/auth-google-busy.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /login. Register page.route('**/api/auth/sign-in/social', async route => { record route.request().postData(); await page.waitForTimeout(3000); await route.fulfill({status: 500, contentType: 'application/json', body: '{}'}) }).
    - expect: Route registered
  2. Click "Continue with Google" and check it within ~500ms.
    - expect: Button visible text is "Connecting to Google…", button is disabled, aria-busy="true", and its accessible name stays "Continue with Google" (aria-label)
    - expect: A POST to /api/auth/sign-in/social was issued with body {"provider":"google","callbackURL":"/dashboard","errorCallbackURL":"/login"}
    - expect: Do not complete a real Google sign-in
  3. Wait for the held request to be answered with 500.
    - expect: Button returns to "Continue with Google" and is enabled
    - expect: A role="status" region contains exactly "Google sign-in could not start."
  4. Repeat on /signup.
    - expect: Same busy state and message; the request body has errorCallbackURL "/signup"

#### 3.6. Aborted social sign-in request reports an error and re-enables the button

**File:** `tests/landing-guest-auth/auth-google-network-failure.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /login with page.route('**/api/auth/sign-in/social', route => route.abort()). Click "Continue with Google".
    - expect: role="status" region shows "Google sign-in could not start."
    - expect: Button is enabled again and reads "Continue with Google"
  2. Click the button a second time.
    - expect: A second request is issued (the user can retry) and the same message is shown

#### 3.7. Double-click on Continue with Google sends only one request

**File:** `tests/landing-guest-auth/auth-google-double-click.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /signup, intercept /api/auth/sign-in/social with a handler that waits ~3s before fulfilling. Double-click the Google button.
    - expect: Exactly one request reaches the route because the button is disabled after the first click

#### 3.8. Callback errors are announced in a status region

**File:** `tests/landing-guest-auth/auth-callback-errors.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /login?error=access_denied.
    - expect: An element with role="status" (aria-live polite) contains "Google sign-in was cancelled."
  2. Navigate to /login?error=state_mismatch.
    - expect: Status text "Google sign-in expired. Try again." (state_invalid and state_not_found give the same text)
  3. Navigate to /login?error=totally_unknown.
    - expect: Status text "Google sign-in could not be completed."
  4. Repeat all three codes on /signup.
    - expect: Identical messages; heading still "Sign up"
  5. Negative: navigate to /login without a query string.
    - expect: No role="status" element is rendered

#### 3.9. Auth error clears when retrying

**File:** `tests/landing-guest-auth/auth-error-clears.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /login?error=access_denied and intercept /api/auth/sign-in/social with a handler that waits ~3s. Click "Continue with Google".
    - expect: While pending the previous error message is removed from the page

#### 3.10. [KNOWN GAP] 'Try as guest' on login and signup opens the guest dashboard

**File:** `tests/landing-guest-auth/auth-try-as-guest.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /login and click "Try as guest" in the "Only here to vote?" block.
    - expect: Spec: lands on /dashboard?guest=1 with "Morgan's polls"
  2. Repeat from /signup.
    - expect: Spec: same destination
    - expect: TODAY'S BEHAVIOUR: both buttons have href / and land on the landing page. Test is expected to fail until the link is corrected.

#### 3.11. [KNOWN GAP] Login and signup have page-specific titles

**File:** `tests/landing-guest-auth/auth-page-titles.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /login and read document.title, then /signup.
    - expect: Expectation (as dashboard and guest pages do): distinct titles such as "Log in · Tiebreak" and "Sign up · Tiebreak"
    - expect: TODAY'S BEHAVIOUR: both pages use the generic landing title "Tiebreak — settle it with the crew". Test is expected to fail until implemented.

#### 3.12. [KNOWN GAP] Auth screens have a skip link

**File:** `tests/landing-guest-auth/auth-skip-link.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /login and press Tab once; repeat on /signup.
    - expect: Per guidance/accessibility.md: first focusable element is a skip link targeting the main landmark
    - expect: TODAY'S BEHAVIOUR: no skip link; the first Tab stop is the "tiebreak" wordmark link, and main has id "main" (not "main-content"). Test is expected to fail until implemented.

### 4. Route protection

**Seed:** `tests/seed.voter.spec.ts`

#### 4.1. Signed-out visit to /dashboard redirects to login

**File:** `tests/landing-guest-auth/protect-dashboard.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /dashboard.
    - expect: URL ends at /login and h1 "Log in" is visible; no creator content flashes

#### 4.2. Signed-out visit to /polls/new redirects to login

**File:** `tests/landing-guest-auth/protect-new-poll.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /polls/new.
    - expect: URL ends at /login and h1 "Log in" is visible

#### 4.3. Signed-out visit to a creator poll page redirects to login

**File:** `tests/landing-guest-auth/protect-creator-poll.spec.ts`

**Steps:**
  1. Fixture state: no session; seedPoll({creatorId: null}) provides a real poll id. Navigate to seeded.creatorPath (/polls/<id>).
    - expect: URL ends at /login with h1 "Log in"
  2. Negative: navigate to /polls/not-a-real-id.
    - expect: Also redirects to /login (auth checked before the poll lookup; verified live with /polls/abc)

#### 4.4. Signed-out voter can open a vote link without a login wall

**File:** `tests/landing-guest-auth/vote-link-public.spec.ts`

**Steps:**
  1. Fixture state: no session; seedPoll({state: 'open', title: 'Where are we eating on Friday?'}). Navigate to seeded.votePath (/p/<id>).
    - expect: URL stays /p/<id>; no redirect to /login or /signup
    - expect: Page title starts with "Cast your vote" and ends with "Tiebreak"; the poll title is visible as h1, with a "Your name" textbox and options
    - expect: No "Log in" or "Sign up" prompt is required to proceed
  2. Repeat with a settled poll (seedPoll({state: 'settled'})).
    - expect: Does not redirect to /login; shows the poll's own state
  3. Negative: navigate to /p/abc (unknown id).
    - expect: URL stays /p/abc, no redirect to /login
    - expect: Title is "Cast your vote · abc · Tiebreak"
    - expect: TODAY'S BEHAVIOUR (observed): the page renders an empty main with no text, no heading and no error message. Assert only no-redirect; an explicit not-found message would be better UX and is covered by a later suite

#### 4.5. Protected dashboard tRPC query rejects without a session

**File:** `tests/landing-guest-auth/protect-trpc-dashboard.spec.ts`

**Steps:**
  1. Fixture state: no session. Using request fixture (no cookies), GET /api/trpc/dashboard.
    - expect: HTTP status 401
    - expect: JSON error.data.code is "UNAUTHORIZED" and message "Authentication required"
    - expect: No poll data in the body
  2. Fixture state: with `creator` signed in (seed.spec.ts), repeat the request via page.request.
    - expect: Status 200 with JSON result.data containing an "open" array (verified live: includes the creator's open poll id/title/closesAt)

#### 4.6. [KNOWN GAP] Unknown routes use designed chrome, not the scaffold header

**File:** `tests/landing-guest-auth/unknown-route-chrome.spec.ts`

**Steps:**
  1. Fixture state: no session. Navigate to /nope.
    - expect: Spec/design: a branded not-found page using Tiebreak chrome: branded copy and the wordmark as a link named "Tiebreak home" to /, as on the landing page and dashboard
    - expect: TODAY'S BEHAVIOUR (verified): shows a leftover scaffold header with links "Home" (/), "Dashboard" (/dashboard) and "Sign In" (/login) above "404" / "This page could not be found.". Page title is the generic "Tiebreak — settle it with the crew".

#### 4.7. [KNOWN GAP] Creator poll page uses designed chrome, not the scaffold header

**File:** `tests/landing-guest-auth/creator-poll-chrome.spec.ts`

**Steps:**
  1. Fixture state: use seed.spec.ts (signed-in `creator`) and seedPoll({creatorId: creator.id}). Navigate to seeded.creatorPath.
    - expect: Spec/design: the same dashboard chrome as /dashboard ("Tiebreak home" link, "My polls"/"Closed" nav, "New poll", user menu)
    - expect: TODAY'S BEHAVIOUR: a leftover scaffold header with "Home" / "Dashboard" links is shown instead.

### 5. Creator session

**Seed:** `tests/seed.spec.ts`

#### 5.1. Signed-in creator sees their own dashboard

**File:** `tests/landing-guest-auth/session-dashboard.spec.ts`

**Steps:**
  1. Fixture state: `creator` signed in (Casey Tester), seedPoll({creatorId: creator.id, title: 'Pizza night: what are we ordering?'}). Navigate to /dashboard.
    - expect: Page title "Dashboard · Tiebreak"
    - expect: h1 "Casey Tester's polls" with summary "1 open · 0 settled"
    - expect: Banner has "Tiebreak home" link, navigation "Dashboard" ("My polls", "Closed"), "New poll" link (href /polls/new) and a button named "Casey Tester"
    - expect: "Skip to content" link targets #main-content
    - expect: Poll card shows the title and a "View live results" link to /polls/<id>
  2. Negative: confirm Morgan's sample polls are absent.
    - expect: Text "Morgan's polls" and "Guest sample" do not appear

#### 5.2. Session persists across reload and new tab

**File:** `tests/landing-guest-auth/session-persistence.spec.ts`

**Steps:**
  1. Fixture state: `creator` signed in. Navigate to /dashboard and reload.
    - expect: Still on /dashboard with h1 "Casey Tester's polls"; no redirect to /login
  2. Open a new page in the same browser context and navigate to /dashboard, then /polls/new.
    - expect: Both load without redirecting to /login; on /dashboard the user menu button shows "Casey Tester" (/polls/new has no user menu today, see 5.7)
  3. Negative: open a page in a new, separate browser context (no cookies) and navigate to /dashboard.
    - expect: Redirects to /login

#### 5.3. User menu shows name and email

**File:** `tests/landing-guest-auth/session-user-menu.spec.ts`

**Steps:**
  1. Fixture state: `creator` signed in. Navigate to /dashboard and click the button named "Casey Tester".
    - expect: Button gets aria-expanded=true and a menu named "Casey Tester" opens
    - expect: Group "My Account" contains a menu item with the creator's exact email (creator.email) and a menu item "Sign Out"
  2. Press Escape.
    - expect: Menu closes and focus returns to the "Casey Tester" button

#### 5.4. Sign Out ends the session and re-protects creator pages

**File:** `tests/landing-guest-auth/session-sign-out.spec.ts`

**Steps:**
  1. Fixture state: `creator` signed in. Navigate to /dashboard, open the user menu and click "Sign Out".
    - expect: Browser navigates to /login with h1 "Log in"
  2. Navigate to /dashboard.
    - expect: Redirects to /login again
  3. Navigate to /polls/new and press browser Back to the previous page.
    - expect: Redirects to /login; no creator content is shown from cache
  4. Negative: GET /api/trpc/dashboard.
    - expect: Status 401 UNAUTHORIZED after sign-out

#### 5.5. Sign Out in one tab invalidates the session in another tab

**File:** `tests/landing-guest-auth/session-sign-out-other-tab.spec.ts`

**Steps:**
  1. Fixture state: `creator` signed in. Open /dashboard in tab A and tab B.
    - expect: Both show the dashboard
  2. Sign Out in tab A, then reload tab B.
    - expect: Tab B redirects to /login

#### 5.6. Signed-in creator visiting /login or /signup is not redirected (observed behaviour)

**File:** `tests/landing-guest-auth/session-visits-auth-screens.spec.ts`

**Steps:**
  1. Fixture state: `creator` signed in (the spec has no stated opinion on this). Navigate to /login.
    - expect: OBSERVED: URL stays /login and the normal "Log in" screen with the "Continue with Google" button renders; there is no redirect to /dashboard
  2. Navigate to /signup and /login?error=access_denied.
    - expect: OBSERVED: /signup shows "Sign up" with the Google button; the error query still shows its status message
  3. Navigate back to /dashboard.
    - expect: Session is unaffected: h1 "Casey Tester's polls" still shows. Note: if the product later redirects signed-in users away from auth screens, update this test to expect /dashboard.

#### 5.7. [KNOWN GAP] New poll page has the creator header and user menu

**File:** `tests/landing-guest-auth/new-poll-chrome.spec.ts`

**Steps:**
  1. Fixture state: `creator` signed in. Navigate to /polls/new and look for the header.
    - expect: Expectation (as on /dashboard): a banner with a button named "Casey Tester" that opens the user menu, with "Sign Out" reachable
    - expect: TODAY'S BEHAVIOUR: the dashboard header is not rendered on /polls/new. The page has its own "Poll creation" navigation with the wordmark and a static "Your account" avatar image that is not the signed-in user's and opens nothing, so a creator cannot sign out or see which account they are in. Test is expected to fail until implemented.
