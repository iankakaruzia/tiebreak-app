# Suggest and Moderate

## Application Overview

E2E plan for voter suggestions (public vote page /p/<pollId>) and creator moderation (/polls/<pollId>) in Tiebreak. Voter-side suites start from tests/seed.voter.spec.ts (anonymous voter on an open poll by Morgan, suggestions enabled, nobody owns it). Creator-side and server suites start from tests/seed.spec.ts (signed-in "Casey Tester" owning "Pizza night: what are we ordering?" with a pending suggestion "Just order salads" from Sam). Each test builds its own state with fixtures from tests/fixtures.ts: `creator`, `seedPoll(spec)` (suggestedBy, suggestionStatus pending/approved/declined, suggestionsEnabled, state open/expired/settled, creatorId), `asVoter(pollId, token)`. App origin http://localhost:3101. Server calls are POSTs to /api/trpc/polls.<procedure> with a plain JSON body (no transformer envelope), content-type application/json; errors come back as {error:{message,data:{code}}}. Observed copy (live): trigger "Suggest something else"; dialog explanation "<creator> decides if it joins the ballot. If it does, it starts at 0 votes."; fields "Your idea" / "Your name"; buttons "Send suggestion" / "Cancel"; waiting message "Your suggestion “<label>” is waiting on <creator>."; sr-only status "Suggestion sent. <creator> decides if it joins the ballot."; pending card is a section with aria-label "Suggestion from <name>" containing "<name> suggested: “<label>”"; moderation status text is in a role=status paragraph on the creator page. Observations from driving: initial focus is "Your idea"; Tab order is Your idea, Your name, Send suggestion, Cancel, then wraps (a focus-guard span sits between, focus never leaves the dialog); the typed idea is kept when the dialog is closed with Escape/Cancel and reopened; the error alert stays until the dialog closes or the next send; a declined label can be suggested again; the fresh ballot name field is empty so the dialog name is empty until typed. Tests in a suite are independent; each begins from a fresh seeded state and avoids relying on other tests' data.

## Test Scenarios

### 1. Suggest entry point

**Seed:** `tests/seed.voter.spec.ts`

#### 1.1. Trigger appears on the ballot when suggestions are enabled

**File:** `tests/suggest-and-moderate/trigger-shown-when-enabled.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ suggestionsEnabled: true, creatorName: 'Morgan' }), no creator. Open the poll's votePath as an anonymous voter.
    - expect: A button named 'Suggest something else' is visible below the options
    - expect: It is at least 44px tall

#### 1.2. Trigger is absent when suggestions are disabled

**File:** `tests/suggest-and-moderate/trigger-hidden-when-disabled.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ suggestionsEnabled: false }). Open votePath.
    - expect: Options and 'Cast my vote' are present
    - expect: No button or text 'Suggest something else' exists on the page
  2. From the page, POST /api/trpc/polls.suggest with {pollId, label:'Nachos', voterName:'Riley', voterAvatar:{seed:'riley',tint:'f8c9b9'}, voterToken:'tok-1'}.
    - expect: HTTP 403, error code FORBIDDEN, message 'Suggestions are off for this poll.'
    - expect: Nothing is added: reloading votePath shows the original options only

#### 1.3. Trigger is available on the race screen after voting

**File:** `tests/suggest-and-moderate/trigger-after-voting.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ options:['Tacos','Ramen'] }). Open votePath, type name 'Riley', choose 'Tacos', click 'Cast my vote', then 'Yes, cast it' in 'Lock in your vote?'.
    - expect: Race screen shows 'Vote counted, Riley' and 'You picked Tacos'
    - expect: A 'Suggest something else' button is at the bottom of the race screen
  2. Click 'Suggest something else', type 'Pho', click 'Send suggestion'.
    - expect: Dialog closes and 'Your suggestion “Pho” is waiting on Casey Tester.' (creator name from the seed) replaces the trigger
    - expect: The creator's pending card, loaded later, shows Riley's name as the author

#### 1.4. Trigger hidden when poll has a waiting suggestion from this voter

**File:** `tests/suggest-and-moderate/trigger-hidden-while-waiting.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ options:['Tacos',{label:'Pho',suggestedBy:'Riley',suggestionStatus:'pending'}] }) and asVoter(pollId, `e2e-suggester-${optionIds['Pho']}`). Open votePath.
    - expect: The text 'Your suggestion “Pho” is waiting on Casey Tester.' is shown
    - expect: No 'Suggest something else' button exists

### 2. Suggest dialog

**Seed:** `tests/seed.voter.spec.ts`

#### 2.1. Dialog opens as a modal with title, explanation and idea focused

**File:** `tests/suggest-and-moderate/dialog-opens-modal.spec.ts`

**Steps:**
  1. Fixture state: default open poll with suggestions on, creator name Morgan. Open votePath, fill the ballot 'Your name' with 'Riley', click 'Suggest something else'.
    - expect: A dialog with aria-modal=true and title 'Suggest something else' is visible
    - expect: Text 'Morgan decides if it joins the ballot. If it does, it starts at 0 votes.' is shown
    - expect: Keyboard focus is on the 'Your idea' input
    - expect: 'Your name' contains 'Riley'
    - expect: 'Send suggestion' is disabled and 'Cancel' is enabled

#### 2.2. Focus is trapped and cycles through the dialog controls

**File:** `tests/suggest-and-moderate/dialog-focus-trap.spec.ts`

**Steps:**
  1. Open the dialog as above and press Tab repeatedly (6+ times), recording document.activeElement each time.
    - expect: Order is 'Your idea', 'Your name', 'Send suggestion' (only once enabled; otherwise skipped), 'Cancel', then returns to the start of the dialog
    - expect: Focus never reaches 'Cast my vote', the options or the ballot name field behind the dialog
  2. Press Shift+Tab from 'Your idea'.
    - expect: Focus wraps to the last control in the dialog ('Cancel')

#### 2.3. Escape closes the dialog and returns focus to the trigger

**File:** `tests/suggest-and-moderate/dialog-escape.spec.ts`

**Steps:**
  1. Open the dialog, type 'Hawaiian' in 'Your idea', press Escape.
    - expect: Dialog is gone
    - expect: Focus is on the 'Suggest something else' trigger
    - expect: No request to polls.suggest was made, no waiting message appears
  2. Reopen the dialog.
    - expect: The typed idea 'Hawaiian' is still in 'Your idea' (observed behaviour)

#### 2.4. Cancel closes the dialog and returns focus to the trigger

**File:** `tests/suggest-and-moderate/dialog-cancel.spec.ts`

**Steps:**
  1. Open the dialog and click 'Cancel'.
    - expect: Dialog closes, focus is on the 'Suggest something else' trigger
    - expect: Any error shown earlier is cleared when reopened

#### 2.5. Send is disabled until both idea and name are filled

**File:** `tests/suggest-and-moderate/dialog-send-gating.spec.ts`

**Steps:**
  1. Open the dialog with an empty ballot name. Observe 'Send suggestion'.
    - expect: Disabled with both fields empty
  2. Type 'Pho' in 'Your idea' only.
    - expect: Still disabled (name empty)
  3. Type 'Riley' in 'Your name'.
    - expect: 'Send suggestion' becomes enabled
  4. Replace the idea with only spaces '   '.
    - expect: Disabled again (whitespace is not a label)
  5. Restore the idea and clear the name.
    - expect: Disabled again

#### 2.6. Name is prefilled from the ballot and edits flow back

**File:** `tests/suggest-and-moderate/dialog-name-sync.spec.ts`

**Steps:**
  1. Type 'Riley' in the ballot's 'Your name' and open the dialog.
    - expect: Dialog 'Your name' is 'Riley'
  2. Change the dialog name to 'Riley B' and close with Cancel.
    - expect: Ballot 'Your name' textbox now shows 'Riley B'

#### 2.7. Input length limits: idea 80, name 60

**File:** `tests/suggest-and-moderate/dialog-length-limits.spec.ts`

**Steps:**
  1. Open the dialog. Type 90 'a' characters into 'Your idea' and 70 'b' characters into 'Your name'.
    - expect: 'Your idea' value is exactly 80 characters
    - expect: 'Your name' value is exactly 60 characters
  2. Send.
    - expect: Suggestion is accepted; waiting message shows the 80-character label
  3. Boundary via API with a different token: POST polls.suggest with an 81-character label, then with a 61-character voterName.
    - expect: Both rejected with a 400 validation error (BAD_REQUEST); nothing is added

### 3. Sending a suggestion

**Seed:** `tests/seed.voter.spec.ts`

#### 3.1. Sending closes the dialog, announces and focuses the waiting message

**File:** `tests/suggest-and-moderate/send-success-feedback.spec.ts`

**Steps:**
  1. Open votePath, type name 'Riley', open the dialog, type 'Hawaiian', click 'Send suggestion'.
    - expect: Dialog closes
    - expect: The trigger is replaced by 'Your suggestion “Hawaiian” is waiting on Morgan.'
    - expect: The role=status region reads 'Suggestion sent. Morgan decides if it joins the ballot.'
    - expect: document.activeElement is the waiting message paragraph

#### 3.2. Pressing Enter in a field submits the form

**File:** `tests/suggest-and-moderate/send-with-enter.spec.ts`

**Steps:**
  1. Fill idea and name, press Enter in 'Your idea'.
    - expect: Suggestion is sent exactly as with the button
  2. Negative: open the dialog with an empty idea and press Enter in 'Your name'.
    - expect: Nothing is sent, dialog stays open

#### 3.3. A pending suggestion is not on the public ballot and survives reload

**File:** `tests/suggest-and-moderate/pending-not-on-ballot.spec.ts`

**Steps:**
  1. Send 'Hawaiian' as Riley. Check the option list on the ballot.
    - expect: Only the original options are listed; 'Hawaiian' is not a radio option
  2. Reload the page.
    - expect: The waiting message 'Your suggestion “Hawaiian” is waiting on Morgan.' is still shown and the trigger is absent
  3. Clear localStorage in a new context (a different voter) and open votePath.
    - expect: The other voter sees no 'Hawaiian' option and no waiting message; they see the 'Suggest something else' trigger

#### 3.4. Server failure shows a retry message and keeps the text

**File:** `tests/suggest-and-moderate/send-server-failure.spec.ts`

**Steps:**
  1. Route POST **/api/trpc/polls.suggest to respond 500. Open the dialog, fill 'Hawaiian' and 'Riley', click 'Send suggestion'.
    - expect: An alert inside the dialog reads 'Could not send your suggestion. Try again.'
    - expect: Dialog stays open; 'Your idea' still contains 'Hawaiian'
    - expect: The 'Send suggestion' button is enabled again
  2. Remove the route and click 'Send suggestion' again.
    - expect: Suggestion is sent and the waiting message appears

### 4. Suggestion rules

**Seed:** `tests/seed.voter.spec.ts`

#### 4.1. Duplicate of a ballot option is rejected case-insensitively and trimmed

**File:** `tests/suggest-and-moderate/duplicate-ballot-option.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ options:['Tacos','Ramen','Burgers'] }). Open dialog, type '  TACOS ' as idea, name 'Riley', press Enter.
    - expect: An element with role=alert reads 'That one is already on the ballot.' inside the dialog
    - expect: 'Your idea' has aria-describedby pointing to that alert
    - expect: Dialog stays open and focus remains in 'Your idea'
    - expect: No waiting message appears
  2. Replace the idea with 'Pho' and send.
    - expect: Suggestion is accepted (the error does not block a valid label)

#### 4.2. Duplicate of another voter's pending suggestion is rejected

**File:** `tests/suggest-and-moderate/duplicate-pending-suggestion.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ options:['Tacos',{label:'Pho',suggestedBy:'Sam',suggestionStatus:'pending'}] }). Open dialog as a new voter, suggest ' pho '.
    - expect: Alert 'That one is already on the ballot.' is shown in the dialog; dialog stays open

#### 4.3. Declined label may be suggested again

**File:** `tests/suggest-and-moderate/declined-label-resuggest.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ options:['Tacos',{label:'Pho',suggestedBy:'Sam',suggestionStatus:'declined'}] }). As a new voter suggest 'Pho'.
    - expect: Accepted; waiting message 'Your suggestion “Pho” is waiting on Casey Tester.' appears (declined labels do not block)

#### 4.4. Only one pending suggestion per voter

**File:** `tests/suggest-and-moderate/one-pending-per-voter.spec.ts`

**Steps:**
  1. Send 'Hawaiian' via the UI as Riley.
    - expect: Trigger is gone
  2. From the page, POST polls.suggest with the same voterToken (read localStorage key tiebreak:voter:<pollId>) and label 'Another'.
    - expect: HTTP 409, CONFLICT, message 'You already have a suggestion waiting.'

#### 4.5. Suggesting on a closed or unknown poll is refused

**File:** `tests/suggest-and-moderate/suggest-closed-or-unknown.spec.ts`

**Steps:**
  1. Fixture state: one seedPoll({ state:'settled' }) and one seedPoll({ state:'expired' }). POST polls.suggest to each with a fresh token.
    - expect: Both return 409 CONFLICT 'Voting has closed.'
  2. POST polls.suggest with pollId 'does-not-exist'.
    - expect: 404 NOT_FOUND 'Poll not found'
  3. Open the dialog on a poll that closes while it is open (seedPoll({ closesInMs: 4000 }); wait for expiry) and send.
    - expect: Alert shows 'Voting has closed.' inside the dialog

#### 4.6. Suggestion carries the voter's name and avatar to the creator

**File:** `tests/suggest-and-moderate/suggestion-carries-identity.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ creatorId: creator.id, creatorName: 'Casey Tester' }) with the creator cookie. In a second browser context pick 'Face 3' and 'Teal', name 'Riley', suggest 'Hawaiian'.
    - expect: Creator page /polls/<id> shows 'Riley suggested: “Hawaiian”' with the avatar image for seed matching Face 3 and tint of Teal

### 5. Pending card

**Seed:** `tests/seed.spec.ts`

#### 5.1. Pending cards show author, label, hint and actions in order

**File:** `tests/suggest-and-moderate/pending-card-content.spec.ts`

**Steps:**
  1. Fixture state: creator + seedPoll({ creatorId, options:['Detroit-style','Pepperoni',{label:'Just order salads',suggestedBy:'Sam',suggestionStatus:'pending'},{label:'Hawaiian',suggestedBy:'Riley',suggestionStatus:'pending'}] }). Open creatorPath.
    - expect: Two sections labelled 'Suggestion from Sam' and 'Suggestion from Riley', in that order
    - expect: First card reads 'Sam suggested: “Just order salads”' and 'Approve it and it joins with 0 votes — your call, house rules'
    - expect: Each card has an author avatar image and the buttons 'Add it' and 'Not this time', each at least 44px tall
    - expect: The pending options are not listed in 'The race'

#### 5.2. New suggestion appears without refresh within the 5s poll

**File:** `tests/suggest-and-moderate/pending-appears-live.spec.ts`

**Steps:**
  1. Fixture state: creator + seedPoll({ creatorId }) with no pending. Open creatorPath and leave it open.
    - expect: No pending cards
  2. In a second context as a voter send 'Hawaiian' as Riley.
    - expect: Within about 5-10 seconds a 'Suggestion from Riley' card appears on the creator page without reload

#### 5.3. Background refresh does not steal focus or disable the buttons

**File:** `tests/suggest-and-moderate/refresh-keeps-focus.spec.ts`

**Steps:**
  1. Fixture state as for 'Pending cards' with one pending suggestion. Focus 'Add it' with the keyboard and wait 12 seconds (two refresh cycles).
    - expect: Focus stays on 'Add it'
    - expect: 'Add it' and 'Not this time' remain enabled (no disabled attribute / aria-disabled)

#### 5.4. Buttons are disabled but focusable while a ruling is in flight

**File:** `tests/suggest-and-moderate/buttons-busy-state.spec.ts`

**Steps:**
  1. Delay POST **/api/trpc/polls.moderateSuggestion by 2 seconds. Click 'Add it' on the first of two pending cards.
    - expect: While in flight 'Add it' and 'Not this time' on every card report disabled, yet document.activeElement can still be the clicked button
    - expect: A second click on 'Add it' sends no second request
  2. Wait for completion.
    - expect: The ruling applies once; remaining card buttons are enabled again

### 6. Approve

**Seed:** `tests/seed.spec.ts`

#### 6.1. Add it puts the option on the race with 0 votes and credit

**File:** `tests/suggest-and-moderate/approve-adds-option.spec.ts`

**Steps:**
  1. Fixture state: creator poll with one pending 'Just order salads' from Sam. Open creatorPath, click 'Add it'.
    - expect: The card disappears
    - expect: 'The race' lists 'Just order salads' with 'Suggested by Sam' and '0 votes'
    - expect: The role=status text reads 'Just order salads added to the ballot with 0 votes'
    - expect: With no other pending cards, focus is on the 'The race' heading
    - expect: The words 'write-in' and 'user-submitted' appear nowhere on the page (case-insensitive)

#### 6.2. Approving with several pending moves focus to the next card

**File:** `tests/suggest-and-moderate/approve-focus-next-card.spec.ts`

**Steps:**
  1. Fixture state: two pending suggestions (Sam 'Just order salads', Riley 'Hawaiian'). Click 'Add it' on Sam's card.
    - expect: Focus lands on the 'Suggestion from Riley' card (section id pending-<optionId>)
    - expect: Status reads 'Just order salads added to the ballot with 0 votes'

#### 6.3. Approved option is on the public ballot and can be voted for

**File:** `tests/suggest-and-moderate/approved-option-votable.spec.ts`

**Steps:**
  1. Approve Sam's suggestion as creator, then in a second context open votePath as a new voter.
    - expect: 'Just order salads' is a radio option
  2. Choose it, enter name, cast and confirm the vote.
    - expect: Vote counted; race shows 'Just order salads' with 1 vote
    - expect: Creator page, within the 5s refresh, shows '1 vote' for it

#### 6.4. Dashboard pending count drops after approval

**File:** `tests/suggest-and-moderate/approve-updates-dashboard.spec.ts`

**Steps:**
  1. Fixture state: creator poll with one pending suggestion. Open /dashboard.
    - expect: The poll card shows '1 suggestion waiting'
  2. Open 'View live results', click 'Add it', return to /dashboard.
    - expect: The '1 suggestion waiting' label is gone

### 7. Decline and undo

**Seed:** `tests/seed.spec.ts`

#### 7.1. Not this time shows a receipt with Undo and leaves the ballot unchanged

**File:** `tests/suggest-and-moderate/decline-receipt.spec.ts`

**Steps:**
  1. Fixture state: creator poll with pending 'Just order salads' from Sam. Click 'Not this time'.
    - expect: The card is replaced by a group named 'Declined suggestion' reading 'Sam’s suggestion declined. Nothing changed on the ballot.' with an 'Undo' button
    - expect: Status text reads 'Suggestion declined — nothing changed on the ballot'
    - expect: Focus is on the receipt group (id decline-receipt)
    - expect: 'The race' still lists only the original options

#### 7.2. Declined voter loses the waiting message and can suggest again

**File:** `tests/suggest-and-moderate/decline-voter-can-resuggest.spec.ts`

**Steps:**
  1. Fixture state: creator poll; voter (second context) sends 'Hawaiian'; creator clicks 'Not this time'. Voter reloads votePath.
    - expect: No waiting message and the 'Suggest something else' trigger is back
    - expect: 'Hawaiian' is not on the ballot
  2. Voter sends 'Hawaiian' again.
    - expect: Accepted; waiting message returns and creator sees a new pending card

#### 7.3. Undo restores the suggestion and focuses it

**File:** `tests/suggest-and-moderate/undo-restores.spec.ts`

**Steps:**
  1. Decline Sam's suggestion, then click 'Undo'.
    - expect: Receipt is gone and 'Suggestion from Sam' card is back, in its original position among pending cards
    - expect: Status reads 'Suggestion restored. It is waiting on you again.'
    - expect: Focus is on the restored card

#### 7.4. Undo after the voter sent a newer suggestion shows a conflict

**File:** `tests/suggest-and-moderate/undo-conflict-newer.spec.ts`

**Steps:**
  1. Voter (second context) sends 'Hawaiian'; creator declines it; voter sends 'Pho'. Creator (page not reloaded) clicks 'Undo'.
    - expect: Status reads 'Riley has sent a newer suggestion.'
    - expect: The receipt disappears and focus moves to 'The race' heading
    - expect: The 'Pho' card is present as pending; 'Hawaiian' is not restored

#### 7.5. [KNOWN GAP] Declining is not recoverable after reload

**File:** `tests/suggest-and-moderate/known-gap-undo-lost-on-reload.spec.ts`

**Steps:**
  1. Decline Sam's suggestion so the receipt is shown, then reload /polls/<id> (repeat variant: navigate to /dashboard and back).
    - expect: The pending card is not shown
    - expect: The 'Declined suggestion' receipt and 'Undo' are gone
    - expect: No other UI control exists to restore the suggestion
    - expect: Known gap per spec: today the Undo lives only in React page state, so a declined suggestion cannot be restored from the UI after reload or navigation (the server-side restore action still works)

#### 7.6. [KNOWN GAP] Declined voter gets no feedback

**File:** `tests/suggest-and-moderate/known-gap-no-decline-feedback.spec.ts`

**Steps:**
  1. Voter sends a suggestion, keeps votePath open; creator declines it. Wait 10 seconds without reloading, then reload.
    - expect: Without reload the voter still sees 'Your suggestion “Hawaiian” is waiting on <creator>.'
    - expect: After reload the waiting message simply disappears and the trigger returns; no message says it was declined
    - expect: Known gap per spec: the voter is given no decline notification; today the message just disappears on next load

#### 7.7. [KNOWN GAP] Public ballot shows no 'Suggested by' credit

**File:** `tests/suggest-and-moderate/known-gap-ballot-no-credit.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ options:['Tacos',{label:'Pho',suggestedBy:'Sam',suggestionStatus:'approved'}] }). Open votePath as a new voter.
    - expect: 'Pho' is an option on the ballot
    - expect: The ballot shows no text 'Suggested by Sam'
    - expect: After voting, the race screen does show 'Suggested by Sam' on 'Pho'
    - expect: Known gap per spec: the credit appears only in the race and the reveal, not on the public ballot

#### 7.8. [KNOWN GAP] Same new label at the same instant can both land as pending

**File:** `tests/suggest-and-moderate/known-gap-concurrent-same-label.spec.ts`

**Steps:**
  1. Fire two polls.suggest requests simultaneously with the same new label 'Pho' and different voterTokens (Promise.all). Repeat up to 10 times with new labels until both succeed.
    - expect: Each call is individually valid; sequentially the second is rejected with 'That one is already on the ballot.'
    - expect: Under concurrency both can return 200 and the creator sees two pending cards with the same label (flaky by nature; assert only that this is possible and do not fail if a run serialises)
    - expect: Known gap per spec: duplicate detection is documented in the README as not race-proof

### 8. Server state machine and authorization

**Seed:** `tests/seed.spec.ts`

#### 8.1. Ruling on an already-ruled suggestion is a conflict, repeating is a no-op

**File:** `tests/suggest-and-moderate/state-machine-transitions.spec.ts`

**Steps:**
  1. Fixture state: creator poll with a pending suggestion S and a declined suggestion D (seedPoll options with suggestionStatus 'pending' and 'declined'). POST polls.moderateSuggestion {pollId, optionId:D, action:'approve'} as the creator.
    - expect: 409 CONFLICT 'That suggestion was already ruled on.'
  2. POST decline for S twice, then decline for D.
    - expect: First returns 200 {suggestionStatus:'declined'}; repeating returns 200 with the same result (no-op); declining D also returns 200
  3. POST approve for an approved option A twice.
    - expect: Both return 200 {suggestionStatus:'approved'}
  4. POST restore for S (declined), then restore again.
    - expect: Both 200 {suggestionStatus:'pending'}; S is pending in the UI after reload

#### 8.2. Approve is refused on a closed poll but decline is allowed

**File:** `tests/suggest-and-moderate/closed-poll-moderation.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ creatorId, state:'settled', options:['Tacos',{label:'Pho',suggestedBy:'Sam',suggestionStatus:'pending'},{label:'Nachos',suggestedBy:'Kai',suggestionStatus:'pending'}] }). POST approve for 'Pho'.
    - expect: 409 CONFLICT 'Voting has closed.'
  2. POST decline for 'Nachos'.
    - expect: 200 {suggestionStatus:'declined'}

#### 8.3. A creator-authored option cannot be moderated

**File:** `tests/suggest-and-moderate/moderate-creator-option.spec.ts`

**Steps:**
  1. Fixture state: creator poll with option 'Tacos' (source creator). POST moderateSuggestion with optionId = optionIds['Tacos'], action 'decline'; also with a random optionId.
    - expect: Both 404 NOT_FOUND 'Poll not found'
    - expect: The option is unchanged on the race

#### 8.4. Signed-out moderation is unauthorized

**File:** `tests/suggest-and-moderate/moderate-signed-out.spec.ts`

**Steps:**
  1. Fixture state: creator-owned poll with a pending suggestion. In a fresh context with no cookies POST moderateSuggestion approve.
    - expect: 401 UNAUTHORIZED
    - expect: The suggestion is still pending when the creator reloads

#### 8.5. Another creator cannot moderate or view the poll

**File:** `tests/suggest-and-moderate/moderate-other-creator.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ creatorId: <a different user id> }) with a pending suggestion, while signed in as the fixture `creator` (who does not own it). POST moderateSuggestion approve.
    - expect: 404 NOT_FOUND
  2. Open /polls/<id> as that creator.
    - expect: Heading 'This poll is missing.' and 'It may belong to another account.'
    - expect: No pending cards or buttons

#### 8.6. An unowned poll cannot be moderated by anyone

**File:** `tests/suggest-and-moderate/moderate-unowned-poll.spec.ts`

**Steps:**
  1. Fixture state: seedPoll({ creatorId: null, options:['Tacos',{label:'Pho',suggestedBy:'Sam',suggestionStatus:'pending'}] }); signed in as `creator`. POST moderateSuggestion approve; then open /polls/<id>.
    - expect: 404 NOT_FOUND
    - expect: Page shows 'This poll is missing.'
    - expect: The suggestion remains pending (not on the public ballot)

### 9. Responsive (voter)

**Seed:** `tests/seed.voter.spec.ts`

#### 9.1. Suggest dialog is usable at 320px width

**File:** `tests/suggest-and-moderate/responsive-dialog-320.spec.ts`

**Steps:**
  1. Set viewport 320x640. Open votePath, type a name, open the suggest dialog.
    - expect: Dialog fits within the viewport with no horizontal scroll on the document
    - expect: 'Your idea', 'Your name', 'Send suggestion' and 'Cancel' are all reachable; 'Send suggestion' is at least 44px tall (52px min) and 'Cancel' at least 44px
    - expect: With the on-screen keyboard simulated by a 320x400 viewport the focused field remains visible
  2. Send a suggestion.
    - expect: Waiting message wraps without horizontal overflow, even with an 80-character label

### 10. Responsive (creator)

**Seed:** `tests/seed.spec.ts`

#### 10.1. Pending card is usable at 320px width

**File:** `tests/suggest-and-moderate/responsive-pending-card-320.spec.ts`

**Steps:**
  1. Fixture state: creator seed with a pending suggestion whose label is 80 characters. Set viewport 320x640 and open creatorPath.
    - expect: document.documentElement.scrollWidth <= 320 (no horizontal scroll)
    - expect: 'Add it' and 'Not this time' are visible, not clipped, and each at least 44px tall
    - expect: The long label wraps inside the card
  2. Click 'Not this time' and check the receipt.
    - expect: Receipt text and 'Undo' (min 44px tall) fit without horizontal scroll
