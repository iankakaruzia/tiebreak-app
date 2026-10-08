# Vote and Confirm

## Application Overview

Covers the public vote page (/p/<pollId>) and the "Lock in your vote?" confirm step of Tiebreak, driven phone-first (mobile-chromium). Default fixture: an open poll "Pizza night: what are we ordering?" by Morgan, options Detroit-style (3 votes, suggested by Priya), Pepperoni (2), Margherita (1), viewed by an anonymous first-time voter. Voter identity is a token at localStorage["tiebreak:voter:<pollId>"]; use asVoter(pollId, token) to become a known voter, or clear localStorage and reload to become a new one. Direct API calls: POST /api/trpc/polls.castVote with a plain JSON body equal to the input object ({pollId, optionId, voterName, voterAvatar:{seed,tint}, voterToken}); the UI itself sends tRPC batch bodies. Observed live: tRPC error codes are 409 CONFLICT "Vote already cast" / "Poll is closed", 404 NOT_FOUND "Poll not found", 400 BAD_REQUEST "Option is not available for voting" and a zod "too_small" message for an empty/whitespace name. Server check order: poll exists -> poll closed -> option valid -> already voted, so a bad option beats an already-voted token. Unless stated, a "voter" has no vote yet and every scenario starts from a fresh seedPoll.

## Test Scenarios

### 1. First view

**Seed:** `tests/seed.voter.spec.ts`

#### 1.1. First-time voter sees the ballot with no login wall

**File:** `tests/vote-and-confirm/first-view-ballot.spec.ts`

**Steps:**
  1. Fixture: seedPoll default open poll (Detroit-style, Pepperoni, Margherita). Open votePath as an anonymous voter with empty storage.
    - expect: No sign-in, account or login prompt is shown
    - expect: Banner shows the tiebreak logo and 'Voting open · closes <Mon D> at <h:mm AM/PM>' in the browser's local time (closes in ~24h)
    - expect: h1 is 'Pizza night: what are we ordering?'
    - expect: Region 'Who’s voting' has textbox 'Your name' (placeholder 'Type your name'), radiogroup 'Pick a face' with radios 'Face 1'..'Face 6', radiogroup 'Pick a colour' with radios 'Peach','Teal','Butter','Lilac'
    - expect: Group 'Pick one' lists exactly Detroit-style, Pepperoni, Margherita in that order
    - expect: No option radio is checked, no face or colour has aria-checked=true
    - expect: Text 'Votes are final — you’ll confirm before it counts.' is visible
    - expect: 'Cast my vote' is disabled
    - expect: Live observation: the ballot does not show 'Suggested by Priya' on Detroit-style; that attribution only appears in the race

#### 1.2. No vote counts or results before voting

**File:** `tests/vote-and-confirm/no-results-before-voting.spec.ts`

**Steps:**
  1. Fixture: default open poll. Open votePath as a fresh voter and read the page text.
    - expect: No percentages, '7 votes', 'Live', 'TIED FOR THE LEAD', 'Your vote' or voter names appear
  2. GET /api/trpc/polls.getVotePage?input={"pollId":"<id>","voterToken":"fresh"} with a never-used token.
    - expect: Response data has alreadyVoted:false, race:null, reveal:null, me:null, mySuggestion:null
    - expect: poll.options contains only id, label, displayOrder (no vote counts)

#### 1.3. Pending suggestions never appear on the ballot; approved ones do

**File:** `tests/vote-and-confirm/suggested-options-on-ballot.spec.ts`

**Steps:**
  1. Fixture: seedPoll with options [Detroit-style {votes:3,suggestedBy:'Priya'}, Pepperoni, {label:'Hawaiian',suggestedBy:'Kai',suggestionStatus:'pending'}, {label:'Calzone',suggestedBy:'Noor',suggestionStatus:'declined'}]. Open votePath.
    - expect: Ballot radios are Detroit-style and Pepperoni only
    - expect: 'Hawaiian' and 'Calzone' appear nowhere in the page nor in the getVotePage options
  2. Select the approved suggestion Detroit-style, enter a name, cast and confirm.
    - expect: Vote is accepted exactly like a creator option; receipt says 'You picked Detroit-style'

### 2. Identity and ballot

**Seed:** `tests/seed.voter.spec.ts`

#### 2.1. Cast button is disabled until both a name and an option exist

**File:** `tests/vote-and-confirm/cast-button-gating.spec.ts`

**Steps:**
  1. Fixture: default open poll. Click the disabled 'Cast my vote' button with nothing filled.
    - expect: Nothing happens; no dialog opens; no error text appears
  2. Fill 'Your name' with 'Sam' only.
    - expect: Button is still disabled with text 'Cast my vote'
  3. Clear the name, select 'Pepperoni' only.
    - expect: Button is still disabled
  4. Fill 'Sam' again.
    - expect: Button is enabled and its text is 'Cast my vote for Pepperoni'

#### 2.2. Whitespace-only name does not enable the cast button

**File:** `tests/vote-and-confirm/whitespace-name.spec.ts`

**Steps:**
  1. Fixture: default open poll. Fill name with '   ' (three spaces) and select Pepperoni.
    - expect: 'Cast my vote' stays disabled, text 'Cast my vote'
  2. Change the name to '  Sam  '.
    - expect: Button enables

#### 2.3. Cast button restates and follows the changed choice

**File:** `tests/vote-and-confirm/cast-button-follows-choice.spec.ts`

**Steps:**
  1. Fixture: default open poll. Enter 'Sam', select Pepperoni, then Margherita, then Detroit-style.
    - expect: Button text goes 'Cast my vote for Pepperoni', then '... for Margherita', then '... for Detroit-style'
    - expect: Only one option radio is checked at any time

#### 2.4. Cast button stays reachable while a long ballot scrolls on a small screen

**File:** `tests/vote-and-confirm/sticky-cast-button.spec.ts`

**Steps:**
  1. Fixture: seedPoll with 12 options (Option 1..Option 12), viewport 320x568. Fill name, select Option 1.
    - expect: Cast button is within the viewport (sticky at the bottom) at scroll position 0
  2. Scroll to the bottom of the page and to the middle.
    - expect: The cast button remains visible and clickable at both positions, and no ballot option is hidden behind it at the bottom of the page

#### 2.5. Face and colour choices are single-select radios with defaults

**File:** `tests/vote-and-confirm/face-and-colour-selection.spec.ts`

**Steps:**
  1. Fixture: default open poll. Click 'Face 3' then 'Face 5'; click 'Lilac' then 'Peach'.
    - expect: Exactly one face has aria-checked=true (Face 5) and exactly one colour (Peach); earlier picks become false
    - expect: Face backgrounds re-tint to the chosen colour (Peach = rgb(248,201,185))
  2. Fresh load with no face or colour picked: check state.
    - expect: No face/colour is checked, yet faces render on the default Teal tint rgb(203,226,216)

#### 2.6. Defaults are submitted when face and colour are not chosen; name is trimmed

**File:** `tests/vote-and-confirm/default-identity-and-trim.spec.ts`

**Steps:**
  1. Fixture: default open poll. Capture the castVote request. Fill name '  Sam  ', select Pepperoni, do not pick a face or colour, cast and confirm.
    - expect: Request voterName is exactly 'Sam'
    - expect: voterAvatar is {seed:'Priya', tint:'cbe2d8'} (first face, Teal)
    - expect: Receipt heading reads 'Vote counted, Sam'
  2. Repeat in a fresh voter choosing 'Face 3' and 'Lilac'.
    - expect: voterAvatar is {seed:'Kai', tint:'e3d2f2'}

#### 2.7. Selected option is unmistakable and not colour-only

**File:** `tests/vote-and-confirm/selected-state-visual.spec.ts`

**Steps:**
  1. Fixture: default open poll. Select 'Pepperoni'.
    - expect: The radio is checked, the row gets a teal fill and cream text, and a '✓' mark appears in the row's circle
    - expect: Unselected rows show an empty circle with no '✓'
    - expect: Exactly one '✓' is present among the options

#### 2.8. Option group keyboard: arrows move, Space selects

**File:** `tests/vote-and-confirm/option-keyboard.spec.ts`

**Steps:**
  1. Fixture: default open poll. Tab to the option group (or focus Detroit-style) and press ArrowDown.
    - expect: Focus moves to Pepperoni and it becomes checked (native radio behaviour); a second ArrowDown moves to Margherita; ArrowUp moves back
  2. Focus an option and press Space; Tab out and back in.
    - expect: Space checks the focused option; a visible focus ring (teal outline) surrounds the row; the choice persists

### 3. Confirm dialog

**Seed:** `tests/seed.voter.spec.ts`

#### 3.1. Confirm dialog contents and initial focus

**File:** `tests/vote-and-confirm/confirm-dialog-contents.spec.ts`

**Steps:**
  1. Fixture: default open poll. Fill '  Sam  ', select Pepperoni, click 'Cast my vote for Pepperoni'.
    - expect: A dialog titled 'Lock in your vote?' opens (role dialog, aria-modal)
    - expect: Description: 'One vote each, and it’s final — you can’t change it once it lands.'
    - expect: Card shows 'YOUR PICK' / 'Pepperoni' and 'Voting as Sam' (trimmed)
    - expect: Buttons 'Yes, cast it' and 'Go back' are present
    - expect: Initial focus is on 'Yes, cast it'
    - expect: No castVote request has been sent yet

#### 3.2. Focus is trapped inside the dialog

**File:** `tests/vote-and-confirm/confirm-dialog-focus-trap.spec.ts`

**Steps:**
  1. Fixture: default open poll. Open the confirm dialog. Press Tab three times, then Shift+Tab three times.
    - expect: Tab order cycles Yes, cast it -> Go back -> Yes, cast it -> Go back
    - expect: Shift+Tab cycles the reverse way
    - expect: Focus never lands on the name field, faces, options or page behind the dialog

#### 3.3. Escape closes the dialog without casting and restores focus

**File:** `tests/vote-and-confirm/confirm-dialog-escape.spec.ts`

**Steps:**
  1. Fixture: default open poll. Fill name, select option, open dialog, press Escape.
    - expect: Dialog closes; no castVote request is made
    - expect: Focus returns to the cast button ('Cast my vote for Pepperoni')
    - expect: Name text and the selected option are unchanged
    - expect: Page is still the ballot

#### 3.4. Go back closes the dialog and keeps form values

**File:** `tests/vote-and-confirm/confirm-dialog-go-back.spec.ts`

**Steps:**
  1. Fixture: default open poll. Pick face 3, Lilac, name 'Sam', Pepperoni. Open dialog, click 'Go back'.
    - expect: Dialog closes, focus is on the cast button, no vote is cast
    - expect: Name, face, colour and option are all still selected
  2. Change the option to Margherita and reopen the dialog.
    - expect: Dialog shows 'Margherita' and 'Voting as Sam'

#### 3.5. Enter key in the name field does not open the dialog or show validation

**File:** `tests/vote-and-confirm/enter-in-name-field.spec.ts`

**Steps:**
  1. Fixture: default open poll. Focus 'Your name' (empty) and press Enter.
    - expect: No dialog, no alert text, focus stays on the name field (the name field is outside both forms)
  2. Fill name and select an option; press Enter in the name field.
    - expect: Observed today: still no dialog (Enter only submits from inside the options form or the cast button)

### 4. Casting and receipt

**Seed:** `tests/seed.voter.spec.ts`

#### 4.1. Cast a vote and see receipt, race and marker

**File:** `tests/vote-and-confirm/cast-happy-path.spec.ts`

**Steps:**
  1. Fixture: default open poll. Name 'Sam', Face 3, Lilac, Pepperoni; open dialog; click 'Yes, cast it'.
    - expect: Heading 'Vote counted, Sam' with 'You picked Pepperoni' is shown and has keyboard focus
    - expect: Document title becomes 'You voted · Pizza night: what are we ordering? · Tiebreak'
    - expect: Live race shows '7 votes', 'Detroit-style' with 'Suggested by Priya', Pepperoni with a 'YOUR VOTE' marker and 43%, Margherita 14% '1 vote', 'TIED FOR THE LEAD'
    - expect: Text 'Who backed what stays hidden until voting closes. Then the whole board opens up.' is shown
    - expect: DB has exactly one vote for the token on Pepperoni with voterName 'Sam'

#### 4.2. No takebacks after casting

**File:** `tests/vote-and-confirm/no-takebacks.spec.ts`

**Steps:**
  1. Fixture: default open poll. Cast a vote, then inspect the page.
    - expect: No radios, no 'Cast my vote' button, no form and no change/undo/remove-vote control anywhere
    - expect: Remaining buttons are only 'Copy link · nudge the stragglers' and 'Suggest something else'
  2. Press Tab through the page.
    - expect: No hidden ballot control receives focus

#### 4.3. Double-clicking 'Yes, cast it' sends one vote

**File:** `tests/vote-and-confirm/double-submit.spec.ts`

**Steps:**
  1. Fixture: default open poll (6 votes). Fill the name, pick 'Pepperoni', open the dialog and double-click 'Yes, cast it'.
    - expect: The receipt 'Vote counted, <name>' appears and no 'Could not cast your vote' alert is shown
    - expect: Observed live: the client does not guard the second click. One HTTP request goes out whose tRPC batch body holds the castVote call twice; the server keeps one and answers the other with CONFLICT. Do not assert on the request count
  2. Read the poll's votes for this voter token from the database.
    - expect: Exactly one row exists for the token; the race shows '7 votes'

### 5. Returning voter

**Seed:** `tests/seed.voter.spec.ts`

#### 5.1. Reload shows the already-voted state, not a ballot

**File:** `tests/vote-and-confirm/returning-voter-reload.spec.ts`

**Steps:**
  1. Fixture: seedPoll default; asVoter(poll.id, poll.voters[1].token) (a voter for Pepperoni). Open votePath.
    - expect: Page shows 'You backed Pepperoni' and 'Votes are final. The race is still on.' with the live race and a 'YOUR VOTE' marker
    - expect: No ballot radios, no name field, no cast button
  2. Cast fresh in a new voter, then reload.
    - expect: After reload the same already-voted state ('You backed <option>') is shown; totals unchanged

#### 5.2. Second tab in the same browser is already voted

**File:** `tests/vote-and-confirm/returning-voter-new-tab.spec.ts`

**Steps:**
  1. Fixture: default open poll. Cast a vote in tab 1, then open votePath in a new tab of the same context.
    - expect: Tab 2 shows 'You backed <option>' and no ballot; total counts one more vote than seeded

#### 5.3. A second browser with fresh storage can vote and totals rise by one

**File:** `tests/vote-and-confirm/second-voter-fresh-storage.spec.ts`

**Steps:**
  1. Fixture: default open poll. Cast as voter A (Pepperoni). Clear localStorage (or use a new context) and reload.
    - expect: A fresh ballot appears with nothing preselected and no name prefilled
  2. Vote as voter B for Margherita.
    - expect: Totals go 6 -> 7 -> 8 votes; Margherita shows 2 votes; each voter has exactly one vote

### 6. Server enforcement

**Seed:** `tests/seed.voter.spec.ts`

#### 6.1. Same token cast twice returns CONFLICT and keeps one vote

**File:** `tests/vote-and-confirm/api-duplicate-token.spec.ts`

**Steps:**
  1. Fixture: default open poll. POST plain JSON {pollId, optionId, voterName:'Dup', voterAvatar:{seed:'Ada',tint:'f8c9b9'}, voterToken:'t1'} to /api/trpc/polls.castVote twice.
    - expect: First returns 200 with {pollId, voteId}; second returns 409 CONFLICT message 'Vote already cast'
    - expect: Only one vote exists for t1 and totals went up by one; a different option with the same token also returns 409

#### 6.2. Two simultaneous requests with the same token produce exactly one vote

**File:** `tests/vote-and-confirm/api-concurrent-same-token.spec.ts`

**Steps:**
  1. Fixture: default open poll. Fire two castVote POSTs with the same token via Promise.all.
    - expect: Exactly one response is 200 and the other is 409 (either order), never two 200s. The 409 message is 'Vote already cast' when the loser's pre-check already sees the winner's vote (observed live), or 'The poll changed. Try again.' when both pass the pre-check and the guarded insert rejects the loser (from source)
    - expect: DB has one row for the token

#### 6.3. Cast on a settled poll is rejected

**File:** `tests/vote-and-confirm/api-settled-poll.spec.ts`

**Steps:**
  1. Fixture: seedPoll({state:'settled'}). POST a valid castVote.
    - expect: 409 CONFLICT 'Poll is closed'; no vote is recorded
  2. Open votePath as a fresh voter.
    - expect: No ballot; settled/closed view is shown instead (reveal, or 'Voting has closed.')

#### 6.4. Cast on an expired-but-open poll is rejected

**File:** `tests/vote-and-confirm/api-expired-poll.spec.ts`

**Steps:**
  1. Fixture: seedPoll({state:'expired'}) (status open, deadline passed). POST a valid castVote.
    - expect: 409 CONFLICT 'Poll is closed'; no vote is recorded

#### 6.5. Unknown poll, foreign option, pending suggestion and empty name are rejected

**File:** `tests/vote-and-confirm/api-invalid-input.spec.ts`

**Steps:**
  1. Fixture: two polls A and B, plus A with a pending suggestion 'Hawaiian'. POST castVote with pollId 'nope'.
    - expect: 404 NOT_FOUND 'Poll not found'
  2. POST to A using B's optionId; then using Hawaiian's (pending) optionId; then optionId 'not-an-option'.
    - expect: Each returns 400 BAD_REQUEST 'Option is not available for voting'; no vote recorded
  3. POST with voterName '' and with '   '; also an empty voterToken.
    - expect: Each returns 400 with a validation message (voterName too_small / token), no vote recorded

#### 6.6. Voter name length is not capped on the server

**File:** `tests/vote-and-confirm/known-gap-api-name-length.spec.ts`

**Steps:**
  1. Fixture: default open poll. POST castVote with voterName of 500 'x' characters.
    - expect: [KNOWN GAP] Spec/intent: names should be capped like suggestions (60). Observed today: 200 and the 500-character name is stored
    - expect: Mark this test as known gap; when fixed expect BAD_REQUEST

### 7. Failure and resilience

**Seed:** `tests/seed.voter.spec.ts`

#### 7.1. 500 from castVote shows an alert and retry succeeds with one vote

**File:** `tests/vote-and-confirm/cast-failure-500-retry.spec.ts`

**Steps:**
  1. Fixture: default open poll. Route **/api/trpc/polls.castVote* to fulfil the first request with status 500 (tRPC error body) then pass through. Fill 'Ada B', select Margherita, open dialog, click 'Yes, cast it'.
    - expect: Dialog closes; alert 'Could not cast your vote. Try again.' appears
    - expect: Focus returns to 'Cast my vote for Margherita'
    - expect: Name 'Ada B' and the Margherita selection are kept
  2. Cast again and confirm.
    - expect: Receipt 'Vote counted, Ada B' appears, the alert is gone, and exactly one vote exists for the token

#### 7.2. Network drop on cast shows the same recovery path

**File:** `tests/vote-and-confirm/cast-failure-network.spec.ts`

**Steps:**
  1. Fixture: default open poll. Abort the first castVote request (route.abort('failed')). Fill form, cast and confirm.
    - expect: Same alert, dialog closed, focus on the cast button, form kept; no vote in the DB
  2. Remove the abort and retry.
    - expect: Vote recorded once

#### 7.3. Poll closes between page load and cast

**File:** `tests/vote-and-confirm/poll-closes-before-cast.spec.ts`

**Steps:**
  1. Fixture: seedPoll with closesInMs ~ 4000. Load votePath, fill name, select an option, wait for the deadline to pass, open dialog and confirm.
    - expect: Server answers 409 'Poll is closed'; the voter sees the failure alert 'Could not cast your vote. Try again.' (written from code: the UI treats every error alike), no vote recorded, and a reload shows the closed/settled view instead of a ballot

#### 7.4. localStorage blocked: page loads and voter can cast once

**File:** `tests/vote-and-confirm/storage-blocked.spec.ts`

**Steps:**
  1. Fixture: default open poll. addInitScript making Storage.prototype.getItem/setItem throw. Open votePath.
    - expect: The ballot renders (no crash)
  2. Fill the form and cast.
    - expect: Vote is accepted once and the receipt is shown in this visit (written from code: getVoterToken falls back to an in-memory token); reload may offer a fresh ballot, document it

#### 7.5. Avatar images fail: faces fall back to tinted circles

**File:** `tests/vote-and-confirm/avatar-fallback.spec.ts`

**Steps:**
  1. Fixture: default open poll. Abort https://api.dicebear.com/** before loading.
    - expect: All six face buttons render without images (img removed after error) as tinted circles (rgb(203,226,216))
    - expect: Clicking 'Face 2' sets aria-checked=true (verified live)
    - expect: Choosing 'Lilac' re-tints the circles; casting still works

### 8. Layout and accessibility

**Seed:** `tests/seed.voter.spec.ts`

#### 8.1. No horizontal scroll at 320px and 375px

**File:** `tests/vote-and-confirm/no-horizontal-scroll.spec.ts`

**Steps:**
  1. Fixture: default open poll. Set viewport 320x640, then 375x667. Measure scrollWidth - clientWidth, also with the confirm dialog open.
    - expect: Difference is 0 at both widths (verified live for the ballot)

#### 8.2. Touch targets are at least 44px

**File:** `tests/vote-and-confirm/touch-targets.spec.ts`

**Steps:**
  1. Fixture: default open poll. At 375px and 320px measure bounding boxes of the six faces, four colour swatches, option rows, cast button, 'Yes, cast it' and 'Go back'.
    - expect: Colour swatches are 44x44, option rows are at least 60px high, cast button is 56px high, dialog buttons at least 48px
    - expect: Faces are at least 44px. Observed today: faces are 49.7px at 412px wide, 43.5px at 375px and 34px at 320px, so this expectation currently FAILS below ~380px (contradicts the spec)

#### 8.3. Skip link and landmarks

**File:** `tests/vote-and-confirm/skip-link-and-landmarks.spec.ts`

**Steps:**
  1. Fixture: default open poll. Press Tab once from page load.
    - expect: 'Skip to content' link becomes visible with a focus style; activating it moves to main#main-content
    - expect: Page has banner and main landmarks and one h1 (the poll title)
    - expect: Name field has a visible label 'Your name'; radiogroups named 'Pick a face' and 'Pick a colour'; option fieldset legend 'Pick one'

#### 8.4. Long labels and a 15-word title wrap without overflow

**File:** `tests/vote-and-confirm/long-text-wrapping.spec.ts`

**Steps:**
  1. Fixture: seedPoll with a 15-word title and options including a 60-character unbroken label and a 3-line label. Viewport 320px; select the long option and open the dialog.
    - expect: Title and labels wrap fully (no clipping, no horizontal scroll); rows grow in height; the cast button text and the dialog 'Your pick' show the long label wrapped

#### 8.5. Reduced motion is respected

**File:** `tests/vote-and-confirm/reduced-motion.spec.ts`

**Steps:**
  1. Fixture: default open poll. emulateMedia reducedMotion 'reduce'. Open the dialog and cast.
    - expect: No transitions/animations longer than ~0.01s on dialog open, selection and race bars (check computed animation-duration/transition-duration)
    - expect: Behaviour is otherwise identical

### 9. Known gaps

**Seed:** `tests/seed.voter.spec.ts`

#### 9.1. [KNOWN GAP] Pick-up-to-N polls are single choice

**File:** `tests/vote-and-confirm/known-gap-multi-choice-poll.spec.ts`

**Steps:**
  1. Fixture: seedPoll({type:'multi', maxChoices:2}). Open votePath.
    - expect: Spec: voter can pick up to 2 options (checkboxes, legend about picking up to 2)
    - expect: [KNOWN GAP] Today: ballot is single-choice radios under 'Pick one'; a direct castVote has only a single optionId, and a second cast with the same token is rejected 'Vote already cast'

#### 9.2. [KNOWN GAP] Validation errors are unreachable for mouse and touch users

**File:** `tests/vote-and-confirm/known-gap-validation-messages.spec.ts`

**Steps:**
  1. Fixture: default open poll. Try to trigger validation: click the disabled cast button; press Enter in the empty name field; submit the options form with Enter on a focused option while name is empty.
    - expect: Spec requires 'Add a name so the crew knows who voted' and 'Pick an option before you cast' with focus on the first invalid field
    - expect: [KNOWN GAP] Today: the button is disabled until both exist so clicking does nothing; Enter in the name field does nothing (the field is not inside a form, verified live: no alert, no dialog, focus stays); the messages and validate() focus logic can only fire from an implicit Enter submit inside the options form when the name is empty, which was not reachable by a normal user

#### 9.3. [KNOWN GAP] Tab title shows the raw poll id

**File:** `tests/vote-and-confirm/known-gap-tab-title.spec.ts`

**Steps:**
  1. Fixture: default open poll. Read document.title on first view.
    - expect: Spec: title uses the poll title
    - expect: [KNOWN GAP] Today: 'Cast your vote · <uuid> · Tiebreak' (verified live). After voting it is 'You voted · Pizza night: what are we ordering? · Tiebreak'

#### 9.4. [KNOWN GAP] Unknown poll id shows an empty loading state before the 404

**File:** `tests/vote-and-confirm/known-gap-unknown-poll-404.spec.ts`

**Steps:**
  1. Open /p/00000000-0000-4000-8000-000000000000 with empty storage and observe for ~10 seconds.
    - expect: Eventually the designed MissingPoll 404 appears (no ballot, no crash)
    - expect: [KNOWN GAP] Today: for several seconds only the empty loading placeholder (main 'Loading poll' with an empty bar) shows while the query retries; the 404 should appear promptly
