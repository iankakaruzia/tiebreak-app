# Create and Share a Poll

## Application Overview

E2E plan for poll creation (/polls/new) and the "Poll created" share step of Tiebreak. All scenarios use the `creator` fixture from tests/fixtures.ts (a brand-new signed-in user named "Casey Tester"; polls made through the UI are deleted automatically). App origin http://localhost:3101. Starting state "signed-in creator on /polls/new" means: sign in via the `creator` fixture and open /polls/new (or click "New poll" on /dashboard). Form defaults: empty title, two empty options (labelled "Option 1" and "Option 2"), closing date = tomorrow, closing time 19:00, mode "One vote each", "Let voters suggest options" switch on (aria-checked="true"). Observed copy: heading "New poll"; field label "What are you deciding?"; counter "2 of 10 · minimum 2"; buttons "Add an option", "Create poll", link "Cancel"; share step shows badge "Poll created", the title as h1, "Paste this into the chat.", the URL, "Copy link", an empty role="status" region, link "Back to dashboard" and "Voting closes <Month D, YYYY at h:mm AM/PM>. Anyone with the link can vote — no account needed." Tests are written as Playwright tests under tests/create-and-share/. Scenarios whose name starts with [KNOWN GAP] describe a deviation from the spec: the last expectation records what the app does today. Scenario 26 additionally describes an observed defect that is not in the known-gap list.

## Test Scenarios

### 1. Happy path

**Seed:** `tests/seed.spec.ts`

#### 1.1. Create a minimal poll with defaults and see the share step

**File:** `tests/create-and-share/create-minimal-poll.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Verify the page title is "New poll · Tiebreak" and the h1 is "New poll".
    - expect: Closing date field holds tomorrow's date and Closing time holds 19:00
    - expect: "One vote each" radio is checked and the "Let voters suggest options" switch has aria-checked="true"
  2. Fill "What are you deciding?" with "Where are we eating on Friday?", Option 1 with "Tacos", Option 2 with "Ramen", then click "Create poll".
    - expect: Share step replaces the form: badge "Poll created", h1 "Where are we eating on Friday?", text "Paste this into the chat."
    - expect: The share URL matches http://localhost:3101/p/<uuid>
    - expect: Text "Voting closes <tomorrow's date, long format> at 7:00 PM. Anyone with the link can vote — no account needed." (e.g. "Voting closes October 7, 2026 at 7:00 PM.")
    - expect: A "Back to dashboard" link with href /dashboard and a "Copy link" button are visible; the role="status" region is empty
  3. Click "Back to dashboard".
    - expect: URL becomes /dashboard and the new poll is listed with the title "Where are we eating on Friday?"

#### 1.2. Whole create flow completes with only the required fields

**File:** `tests/create-and-share/create-flow-is-short.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Fill only the title and the two options; do not touch date, time, mode or the switch.
    - expect: No other field is required: the form shows no validation errors before submit
  2. Press Enter while focus is in Option 2 (native form submit).
    - expect: Form submits and the "Poll created" share step appears (flow = 3 inputs + 1 submit)

### 2. Options list

**Seed:** `tests/seed.spec.ts`

#### 2.1. Options list starts with two options and a counter

**File:** `tests/create-and-share/options-initial-state.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Inspect the Options group.
    - expect: Exactly two text inputs labelled "Option 1" and "Option 2" (visually hidden labels)
    - expect: Counter text "2 of 10 · minimum 2"
    - expect: Both "Remove option 1" and "Remove option 2" buttons are disabled; "Add an option" is enabled

#### 2.2. Add options up to ten then Add is disabled

**File:** `tests/create-and-share/options-add-up-to-ten.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Click "Add an option" 8 times, checking the counter after each click.
    - expect: Counter reads "3 of 10 · minimum 2" ... "10 of 10 · minimum 2"
    - expect: Inputs are labelled "Option 1" through "Option 10" with matching "Remove option N" buttons
    - expect: At 10 options "Add an option" is disabled and an eleventh input cannot be created; all remove buttons are enabled
  2. Click "Remove option 10".
    - expect: Counter reads "9 of 10 · minimum 2" and "Add an option" is enabled again

#### 2.3. Removing a middle option keeps the other values and relabels

**File:** `tests/create-and-share/options-remove-middle.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Add options until there are 10 and fill them O0..O9.
    - expect: Ten inputs hold O0..O9
  2. Click "Remove option 5" (the value O4).
    - expect: Nine inputs remain with values O0,O1,O2,O3,O5,O6,O7,O8,O9 in that order
    - expect: Labels are renumbered Option 1..Option 9; counter "9 of 10 · minimum 2"
  3. Remove options until two remain.
    - expect: Counter "2 of 10 · minimum 2" and both remove buttons are disabled

#### 2.4. Created poll keeps the entered option order

**File:** `tests/create-and-share/options-order-preserved.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Enter title "Order check" and options "Zebra", "Apple", then add a third "Mango". Create the poll.
    - expect: Share step is shown
  2. Read the share URL, open it in a new signed-out browser context (no cookies).
    - expect: Vote page shows the title and, under "Pick one", the options in the order Zebra, Apple, Mango (not alphabetical)

### 3. Validation

**Seed:** `tests/seed.spec.ts`

#### 3.1. Submitting an empty form shows errors and focuses the title

**File:** `tests/create-and-share/validation-empty-form.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Click "Create poll" with everything empty.
    - expect: Alert "Add a question first." (id poll-title-error) under the title
    - expect: Alerts "Add an option." under Option 1 and under Option 2
    - expect: #poll-title, #option-0 and #option-1 have aria-invalid="true" and aria-describedby pointing to their error ids; date/time fields are not invalid
    - expect: Focus is on #poll-title (the first invalid field) and no request to polls.create is sent

#### 3.2. Whitespace-only title and options count as empty, and focus follows the first invalid field

**File:** `tests/create-and-share/validation-whitespace-and-focus-order.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Enter "   " as the title, "A" in Option 1 and "   " in Option 2. Click "Create poll".
    - expect: "Add a question first." under the title and "Add an option." under Option 2 only; focus on the title
  2. Enter a valid title and submit again.
    - expect: Title error is gone and its aria-invalid attribute removed; focus moves to Option 2 (#option-1)
  3. Fill Option 2 with "B" and submit.
    - expect: All errors are cleared and the share step appears

#### 3.3. Duplicate options are rejected case-insensitively after trimming

**File:** `tests/create-and-share/validation-duplicate-options.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Enter a title, Option 1 "Tacos", Option 2 "  tacos ". Click "Create poll".
    - expect: Both option fields show the alert "Options must be unique." with aria-invalid="true" and aria-describedby set
    - expect: Focus is on Option 1 (first duplicate); no request is sent
  2. Change Option 2 to "Ramen" and submit.
    - expect: Errors disappear and the poll is created
  3. Boundary: in a new form use three options "A", "b", "B".
    - expect: Only the options that collide (Option 2 and Option 3) show "Options must be unique."; Option 1 has no error

#### 3.4. Closing time in the past is rejected

**File:** `tests/create-and-share/validation-past-closing-time.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Fill title and two options; set Closing date to 2020-01-01. Click "Create poll".
    - expect: Alerts "Choose a future closing time." under both Closing date (closing-date-error) and Closing time (closing-time-error), both fields aria-invalid="true"
    - expect: Focus is on Closing date
  2. Set Closing date to a future date and submit.
    - expect: Errors clear and the poll is created
  3. Boundary: set date to today and time to one minute earlier than now, submit.
    - expect: Same "Choose a future closing time." errors

#### 3.5. Cleared closing date or time is rejected

**File:** `tests/create-and-share/validation-cleared-date-time.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Fill title and options, clear Closing date, submit.
    - expect: Alert "Choose a closing date." only under Closing date; focus on Closing date
  2. Restore the date (e.g. 2030-01-01), clear Closing time, submit.
    - expect: Alert "Choose a closing time." only under Closing time; focus on Closing time
  3. Clear both and submit.
    - expect: Both errors appear, focus on Closing date

#### 3.6. Pick-up-to-N limit must be between 2 and the option count

**File:** `tests/create-and-share/validation-max-choices-bounds.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Fill title and two options, choose "Pick up to N".
    - expect: "Maximum picks" field appears with value 2, min=2 and max=2
  2. Set Maximum picks to 3 and submit; then 1; then clear it.
    - expect: Each time the alert "The pick limit cannot exceed the options or be less than two." (max-choices-error) appears, #max-choices has aria-invalid="true" and aria-describedby, and focus moves to #max-choices
  3. Add a third option (max attribute becomes 3), fill it, set Maximum picks to 3 and submit.
    - expect: Error clears and the poll is created

#### 3.7. First invalid field wins when several sections are invalid

**File:** `tests/create-and-share/validation-focus-first-invalid.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Fill the title and Option 1 only, clear Closing date and choose "Pick up to N" with Maximum picks 1. Submit.
    - expect: Errors on Option 2 ("Add an option."), Closing date and Maximum picks; focus is on Option 2, not on the later fields
  2. Fix Option 2 and submit again.
    - expect: Focus moves to Closing date; errors for the fixed field are gone while the others remain
  3. Fix the date and submit.
    - expect: Focus moves to #max-choices; after fixing it the poll is created

### 4. Poll type and suggestions

**Seed:** `tests/seed.spec.ts`

#### 4.1. Poll type radios are keyboard operable and Maximum picks appears only for Pick up to N

**File:** `tests/create-and-share/poll-type-radios.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Verify "One vote each" is checked (radio group "How many picks") and no "Maximum picks" field exists.
    - expect: Radios named "One vote each" and "Pick up to N" exist; one checked
  2. Focus the radio group with the keyboard and press ArrowDown/ArrowRight to select "Pick up to N".
    - expect: "Pick up to N" is checked; "Maximum picks" (spinbutton) appears with min=2, max=2 (the option count)
  3. Add options and verify max follows the count (e.g. 5 options gives max=5); then switch back to "One vote each" with ArrowUp.
    - expect: Maximum picks disappears again; with one vote each no pick-limit error can occur even if the hidden value is invalid

#### 4.2. Suggestions switch toggles with keyboard and mouse

**File:** `tests/create-and-share/suggestions-switch.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Locate the switch named "Let voters suggest options" (role="switch").
    - expect: aria-checked="true"; helper text "Suggestions land with you first — nothing hits the ballot until you approve it."
  2. Focus it with Tab and press Space; press Enter; click it.
    - expect: aria-checked toggles false, true, false on each interaction; focus ring stays visible

#### 4.3. Poll created with suggestions off has no suggestion link on its vote page

**File:** `tests/create-and-share/suggestions-off-vote-page.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Turn the switch off, enter title and two options, create the poll.
    - expect: Share step appears
  2. Open the share URL in a signed-out context.
    - expect: Vote page lists the options under "Pick one" and contains no "Suggest something else" control

#### 4.4. Poll created with suggestions on shows Suggest something else on its vote page

**File:** `tests/create-and-share/suggestions-on-vote-page.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Leave the switch on, enter title and two options (A, B), create the poll.
    - expect: Share step appears
  2. Open the share URL in a signed-out context.
    - expect: Vote page shows A and B and a "Suggest something else" control

#### 4.5. [KNOWN GAP] Pick up to N poll is created but the vote page offers a single-choice ballot

**File:** `tests/create-and-share/pick-up-to-n-vote-page.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Enter title "Weekend hike?", options Zebra, Apple, Mango, choose "Pick up to N", Maximum picks 3, create the poll.
    - expect: Share step appears and the poll is created without error
  2. Open the share URL in a signed-out context.
    - expect: Spec: the voter can pick up to 3 options (multi-select ballot)
    - expect: Known gap: the vote page shows the heading "Pick one" with radio options, so only one option can be chosen and the server accepts one option per voter

### 5. Share step

**Seed:** `tests/seed.spec.ts`

#### 5.1. Share URL uses the real origin and is truncated with a title tooltip

**File:** `tests/create-and-share/share-url-origin.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Create a poll (title "Share me", options A and B).
    - expect: Element data-testid="poll-share-url" text matches ^http://localhost:3101/p/[0-9a-f-]{36}$
    - expect: Its title attribute equals the full URL; it has CSS truncation (text-overflow: ellipsis)
  2. Open the URL in a new tab of the creator context.
    - expect: The vote page for that poll loads with heading "Share me"

#### 5.2. Copy link writes the exact URL and announces Link copied

**File:** `tests/create-and-share/share-copy-link.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new with clipboard-read and clipboard-write permissions granted. Create a poll. Verify the role="status" region is initially empty.
    - expect: Status region exists with empty text
  2. Click "Copy link".
    - expect: Status region shows "Link copied"
    - expect: navigator.clipboard.readText() returns exactly the text of the poll-share-url element

#### 5.3. [KNOWN GAP] Clipboard failure on the share step announces nothing

**File:** `tests/create-and-share/share-copy-link-failure.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Before creating, override navigator.clipboard.writeText to reject (addInitScript). Create a poll and click "Copy link".
    - expect: Spec: a fallback message is announced (as other Copy actions in the app do)
    - expect: Known gap: the role="status" region stays empty and nothing else appears; no crash or console error page

#### 5.4. Share URL opens the vote page for signed-out visitors and the poll appears on the dashboard

**File:** `tests/create-and-share/share-open-signed-out-and-dashboard.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Create a poll titled "Dashboard check" with options Red, Green, Blue.
    - expect: Share step shown
  2. Open the share URL in a fresh signed-out context.
    - expect: Vote page shows "Dashboard check" and options Red, Green, Blue in that order; no redirect to /login
  3. In the creator context click "Back to dashboard".
    - expect: Dashboard lists "Dashboard check" as an open poll

#### 5.5. Closing time sentence reflects a custom date and time

**File:** `tests/create-and-share/share-closing-sentence.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Fill valid fields, set Closing date 2030-06-15 and Closing time 08:30 and create.
    - expect: Share step says "Voting closes June 15, 2030 at 8:30 AM. Anyone with the link can vote — no account needed." (use a fixed browser timezone in the test config)

#### 5.6. Titles of any shape render on the share step without breaking layout

**File:** `tests/create-and-share/share-title-free-text.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Create polls (one test iteration each, using a fresh form) with titles: "Pizza"; a 15-word title; "Weekend hike? 🥾 — \"where\" & when!"; <script>alert(1)</script>; and a 120-character unbroken string.
    - expect: Each share step h1 shows the title text verbatim (HTML is not interpreted; no dialog appears)
    - expect: document.documentElement.scrollWidth <= window.innerWidth at 1280px and the long string wraps (break-words) instead of overflowing
    - expect: Share URL and Copy link stay visible and operable

### 6. Failure and server enforcement

**Seed:** `tests/seed.spec.ts`

#### 6.1. Server failure shows an alert, keeps the values and Try again resubmits

**File:** `tests/create-and-share/failure-server-error-retry.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Route **/api/trpc/polls.create* to return 500 (INTERNAL_SERVER_ERROR JSON). Fill title "Retry me", options A, B and click "Create poll".
    - expect: Alert (accessible name "Poll creation failed") with text "Could not create your poll. Try again." and a "Try again" button
    - expect: Form remains: title "Retry me", options A and B, date/time unchanged; "Create poll" is enabled again
  2. Remove the route override (or continue the request) and click "Try again".
    - expect: Share step "Poll created" appears with title "Retry me"; exactly two create requests were made

#### 6.2. Double-clicking Create poll creates only one poll

**File:** `tests/create-and-share/failure-double-submit.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Route polls.create* to delay the request by about 1.5 s (count calls). Fill valid fields and double-click "Create poll".
    - expect: Button text becomes "Creating poll..." and is disabled
    - expect: Exactly one polls.create request is made; share step appears
  2. Go to /dashboard.
    - expect: Exactly one poll with that title is listed

#### 6.3. Server rejects invalid create payloads

**File:** `tests/create-and-share/server-validation.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new (any page on the origin). From the page, POST JSON (plain body, no wrapper) to /api/trpc/polls.create with a valid base payload {title, options:["a","b"], closesAt: tomorrow ISO, type:"single", maxChoices:1, suggestionsEnabled:true} modified as below.
    - expect: Baseline payload succeeds (200)
  2. Send each invalid variant: one option; eleven options; options ["a","A"]; closesAt one second in the past; type "single" with maxChoices 2; type "multi" with maxChoices 1; type "multi" with maxChoices 3 and two options.
    - expect: Every response is HTTP 400 with error code BAD_REQUEST and messages: "Too small: expected array to have >=2 items", "Too big: expected array to have <=10 items", "Options must be unique", "Closing time must be in the future", "Single-choice polls allow one choice", "Pick-up-to-N polls require at least two choices", "Choice limit cannot exceed the option count" respectively
    - expect: No poll is created for any of them (dashboard unchanged)

#### 6.4. Creating a poll without a session is rejected

**File:** `tests/create-and-share/server-unauthorized.spec.ts`

**Steps:**
  1. Starting state: no session (use a fresh context without the creator cookies). POST a valid payload to http://localhost:3101/api/trpc/polls.create.
    - expect: HTTP 401, error code UNAUTHORIZED, message "Authentication required"
  2. Navigate the same signed-out context to /polls/new.
    - expect: Redirected to /login

### 7. Navigation, responsive and keyboard

**Seed:** `tests/seed.spec.ts`

#### 7.1. Cancel returns to the dashboard without creating a poll

**File:** `tests/create-and-share/cancel-returns-to-dashboard.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Type a title and one option, then click "Cancel".
    - expect: URL becomes /dashboard; the typed values are discarded
  2. Inspect the dashboard.
    - expect: No new poll is listed (poll count unchanged)

#### 7.2. [KNOWN GAP] Create page shows a generic avatar and only Cancel leads back to the dashboard

**File:** `tests/create-and-share/create-page-identity-and-nav.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Inspect the navigation landmark "Poll creation".
    - expect: Spec: the nav shows the signed-in creator's identity ("Casey Tester") and links back to the dashboard
    - expect: Known gap: the nav contains only the Tiebreak wordmark link and an avatar with role="img" and accessible name "Your account" (a generic placeholder); the only link to /dashboard is "Cancel"

#### 7.3. Form and share step have no horizontal scroll at 320px

**File:** `tests/create-and-share/responsive-320.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new at a 320x700 viewport. Measure document.documentElement.scrollWidth.
    - expect: scrollWidth <= 320 on the form (observed 305)
    - expect: Every control (inputs, remove buttons, switch, Create poll) is fully within the viewport
  2. Fill title "Short" and options A, B and create the poll. Measure again.
    - expect: Expected: scrollWidth <= 320 and the URL pill truncates within the viewport
    - expect: OBSERVED DEFECT (not a known gap): the share step overflows horizontally, scrollWidth was 708 at 320px; the frame, nav and main grow wider than the viewport. This test is expected to FAIL today.

#### 7.4. Whole form is operable by keyboard with a skip link and correct page title

**File:** `tests/create-and-share/keyboard-and-a11y.spec.ts`

**Steps:**
  1. Starting state: signed-in creator on /polls/new. Check document.title.
    - expect: Title is "New poll · Tiebreak"
  2. Press Tab once.
    - expect: "Skip to content" link becomes visible and focused; pressing Enter moves focus/scroll to #main-content
  3. Tab through the page entirely with the keyboard: wordmark, title, Option 1 + Remove (disabled, skipped), Option 2, "Add an option", Closing date, Closing time, radio group, switch, "Create poll", "Cancel". Fill the form and submit with the keyboard only.
    - expect: Every control receives a visible focus ring (3px teal outline) in DOM order and nothing is skipped or unreachable
    - expect: Poll is created and "Copy link" and "Back to dashboard" are reachable and operable by Tab/Enter on the share step
  4. Trigger validation errors and check semantics.
    - expect: Each error is a role="alert" paragraph linked through aria-describedby and its input has aria-invalid="true"; every input has an accessible name (labels "What are you deciding?", "Option N", "Closing date", "Closing time", "Maximum picks")
