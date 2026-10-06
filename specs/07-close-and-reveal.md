# Close and Reveal

## Application Overview

E2E plan for closing a Tiebreak poll (manual End voting, deadline auto-close, server-side enforcement after close, authorization), the settled Reveal (winner, tie, nobody voted, attribution, viewer context), Copy result / Copy link, Reopen voting, failure handling, motion/responsive behaviour, and known gaps. App origin http://localhost:3101. Fixtures come from tests/fixtures.ts (creator, seedPoll, asVoter). Base fixture state "PIZZA" (creator seed, tests/seed.spec.ts): creator Casey Tester owns open poll "Pizza night: what are we ordering?" with Detroit-style 3 votes (voters Priya, Ada, Kai; suggested by Priya), Pepperoni 2 (Noor, Theo), Margherita 1 (Lena), plus a pending suggestion "Just order salads" from Sam; 6 votes. Creator view /polls/<id>, public view /p/<id>. Voter seed (tests/seed.voter.spec.ts): anonymous browser on /p/<id> of a similar open poll. Every scenario seeds its own poll, starts from a fresh state and is independent. Observed live text (verified): reveal heading "It’s settled."; "✓ Winner"; "3 votes · won by 1"; "Backed by"; footer "7 votes in. Closed Oct 6, 2026, 8:07 PM by Casey Tester."; buttons "Copy result", "Copy link", "Reopen voting" (creator only); status announcements "Result copied" / "Link copied"; reopen dialog "Reopen voting?" with "New closing time" (datetime-local, id reopen-closes-at, default now+24h, min = now), buttons "Reopen voting" / "Keep it closed"; error "Choose a future closing time."; latecomer line "You didn’t vote this time."; tie heading "Tied at N votes each." with sentence "A and B finished level. Nobody wins this one — someone’s going to have to flip a coin or choose again." Dates below are written as <date> and must be matched by formatting the stored closesAt/settledAt in the browser locale, e.g. "Closed Oct 6, 2026, 8:07 PM".

## Test Scenarios

### 1. End voting

**Seed:** `tests/seed.spec.ts`

#### 1.1. End voting settles the poll immediately and shows the reveal

**File:** `tests/close-and-reveal/end-voting-shows-reveal.spec.ts`

**Steps:**
  1. Fixture: seedPoll({creatorId: creator.id, title: 'Pizza night: what are we ordering?', options: [{label:'Detroit-style', votes:['Priya','Ada','Kai'], suggestedBy:'Priya'}, {label:'Pepperoni', votes:['Noor','Theo']}, {label:'Margherita', votes:['Lena']}, {label:'Just order salads', suggestedBy:'Sam', suggestionStatus:'pending'}]}). Open creatorPath.
    - expect: Status text 'Voting open' and 'The race' heading are visible
    - expect: 'End voting' button is visible in the Share region
  2. Click 'End voting'.
    - expect: Page switches to the reveal: banner 'Voting closed', h1 'It’s settled.', region 'Winning option' with 'Detroit-style'
    - expect: Race, moderation region ('Suggestion from Sam') and 'End voting' button are gone
    - expect: Buttons 'Copy result', 'Copy link', 'Reopen voting' are shown
    - expect: Footer reads '6 votes in. Closed <date> by Casey Tester.'
    - expect: No network polling requests are issued after the switch (wait 6s and assert no further getCreatorPoll calls)

#### 1.2. Public link shows the reveal to everyone after End voting

**File:** `tests/close-and-reveal/end-voting-public-link.spec.ts`

**Steps:**
  1. Fixture: PIZZA state (Detroit-style 3 [Priya, Ada, Kai], Pepperoni 2 [Noor, Theo], Margherita 1 [Lena]). Open creatorPath and click 'End voting'. Then in a second fresh browser context open votePath.
    - expect: Public page shows 'VOTING CLOSED', h1 'It’s settled.', 'Detroit-style' as Winner
    - expect: No ballot ('Cast my vote') and no 'Reopen voting' button
    - expect: 'Copy result' and 'Copy link' are present

#### 1.3. Dashboard lists the ended poll under Settled with its result

**File:** `tests/close-and-reveal/end-voting-dashboard.spec.ts`

**Steps:**
  1. Fixture: PIZZA state. Open /dashboard and confirm '1 open · 0 settled' and 'No settled polls'. Open the poll and End voting, then go to /dashboard.
    - expect: Heading summary reads '0 open · 1 settled'
    - expect: A SETTLED card shows the title, 'Detroit-style won' and '6 votes'
    - expect: The poll is no longer under 'Needs you'

#### 1.4. Ending an already-settled poll again is a harmless no-op

**File:** `tests/close-and-reveal/end-voting-twice.spec.ts`

**Steps:**
  1. Fixture: PIZZA state. Open creatorPath in two tabs. Click 'End voting' in tab A. In tab B (still showing the open race) click 'End voting'.
    - expect: Tab B settles without an error toast; no 'Could not end voting. Try again.'
    - expect: Both tabs show the same reveal and the same closed timestamp (settledAt not rewritten)

### 2. Auto-close on public surface

**Seed:** `tests/seed.voter.spec.ts`

#### 2.1. Expired poll settles on the next public page read

**File:** `tests/close-and-reveal/auto-close-public-page.spec.ts`

**Steps:**
  1. Fixture: seedPoll({state:'expired', options:[{label:'Tacos', votes:['Priya','Ada']}, {label:'Ramen', votes:['Kai']}, 'Burgers']}) (still marked open, deadline a minute ago). Open votePath as an anonymous visitor without clicking anything else.
    - expect: Page shows h1 'It’s settled.', Winner 'Tacos', '2 votes · won by 1', backers Priya and Ada
    - expect: Footer shows '3 votes in. Closed <date> by Casey Tester.'; no ballot is rendered
    - expect: 'Burgers' row says 'Nobody took this one'

#### 2.2. Ballot left open past the deadline refuses the vote and records nothing

**File:** `tests/close-and-reveal/auto-close-late-vote-refused.spec.ts`

**Steps:**
  1. Fixture: seedPoll with state 'open' and closesInMs of 8000 (Tacos ['Priya','Ada'], Ramen ['Kai'], Burgers none). Open votePath straight away so the ballot renders, fill the name and pick 'Tacos'. Wait until the 8 seconds have passed in real time (the server clock decides; the browser clock cannot be faked for this), then click 'Cast my vote' and 'Yes, cast it'.
    - expect: Submission is refused with a closed-poll message or the page switches to the reveal; no 'Vote counted' screen
    - expect: Reloading votePath shows the reveal with Tacos' count unchanged (query votes table: no new row for the voter token)

#### 2.3. Expired poll with zero votes settles as 'Nobody voted.'

**File:** `tests/close-and-reveal/auto-close-no-votes.spec.ts`

**Steps:**
  1. Fixture: seedPoll({state:'expired', options:['Tacos','Ramen']}). Open votePath.
    - expect: h1 'Nobody voted.'; both options say 'Nobody took this one'; footer '0 votes in. Closed <date> by Casey Tester.'

### 3. Auto-close on owner surfaces

**Seed:** `tests/seed.spec.ts`

#### 3.1. Expired poll settles when the creator opens the creator page

**File:** `tests/close-and-reveal/auto-close-creator-page.spec.ts`

**Steps:**
  1. Fixture: seedPoll({creatorId: creator.id, state:'expired', options:[{label:'Detroit-style', votes:['Priya','Ada','Kai']}, {label:'Pepperoni', votes:['Noor','Theo']}, {label:'Margherita', votes:['Lena']}]}). Open creatorPath directly.
    - expect: Reveal shown (h1 'It’s settled.', Winner 'Detroit-style', '3 votes · won by 1') with 'Reopen voting' available
    - expect: No 'Voting open' status and no 'End voting' button

#### 3.2. Expired poll settles when the dashboard is read

**File:** `tests/close-and-reveal/auto-close-dashboard.spec.ts`

**Steps:**
  1. Fixture: seed one open PIZZA poll and one state:'expired' poll titled 'Lunch spot' (Tacos 2 [Priya, Ada], Ramen 1 [Kai]), both owned by creator. Open /dashboard.
    - expect: Summary '1 open · 1 settled'
    - expect: 'Lunch spot' card is under SETTLED with 'Tacos won' and '3 votes'; PIZZA stays open

### 4. Closed-poll enforcement (public)

**Seed:** `tests/seed.voter.spec.ts`

#### 4.1. Server rejects castVote on a settled poll

**File:** `tests/close-and-reveal/closed-poll-rejects-vote.spec.ts`

**Steps:**
  1. Fixture: seedPoll({state:'settled', options:[{label:'Tacos', votes:['Priya','Ada']}, {label:'Ramen', votes:['Kai']}]}). Call the tRPC castVote procedure directly (request.post) with a fresh voter token, name 'Mo' and option Ramen.
    - expect: Response is CONFLICT with message 'Poll is closed'
    - expect: The reveal still shows '3 votes in' and Mo is absent from Ramen's backers

#### 4.2. Server rejects suggest on a settled poll and the UI hides the form

**File:** `tests/close-and-reveal/closed-poll-rejects-suggest.spec.ts`

**Steps:**
  1. Fixture: settled poll as above with suggestionsEnabled true. Open votePath and look for 'Suggest something else'. Then call the suggest procedure directly with label 'Pho'.
    - expect: No 'Suggest something else' control on the reveal
    - expect: Direct call fails with 'Voting has closed.'; no new option appears in the reveal

#### 4.3. A pending suggestion at close is excluded from the results

**File:** `tests/close-and-reveal/closed-pending-suggestion-excluded.spec.ts`

**Steps:**
  1. Fixture: seedPoll({state:'settled', options:[{label:'Tacos', votes:['Priya','Ada']}, {label:'Ramen', votes:['Kai']}, {label:'Pho', suggestedBy:'Sam', suggestionStatus:'pending'}]}). Open votePath.
    - expect: 'Pho' appears nowhere on the page
    - expect: Footer '3 votes in'; Full results lists only Ramen

### 5. Closed-poll enforcement (creator)

**Seed:** `tests/seed.spec.ts`

#### 5.1. Approving a pending suggestion after close is refused

**File:** `tests/close-and-reveal/closed-poll-rejects-approve.spec.ts`

**Steps:**
  1. Fixture: PIZZA state including pending suggestion 'Just order salads' by Sam (get its optionId from optionIds). Open creatorPath and note the 'Add it' button. In a second tab End voting. Back in the first tab (still showing the stale race) click 'Add it'; also call the approve procedure directly.
    - expect: Approval is rejected with 'Voting has closed.'
    - expect: Reveal contains no 'Just order salads' option and totals are unchanged

### 6. Authorization

**Seed:** `tests/seed.spec.ts`

#### 6.1. Signed-out endVoting and reopenVoting are UNAUTHORIZED

**File:** `tests/close-and-reveal/auth-signed-out.spec.ts`

**Steps:**
  1. Fixture: PIZZA open poll, plus a settled poll owned by the creator. In a context WITHOUT the creator cookie call endVoting on the open poll and reopenVoting on the settled poll via tRPC.
    - expect: Both return UNAUTHORIZED
    - expect: Polls keep their states (open stays open, settled stays settled)

#### 6.2. Another creator or an unowned poll yields NOT_FOUND

**File:** `tests/close-and-reveal/auth-wrong-owner.spec.ts`

**Steps:**
  1. Fixture: seedPoll({creatorId: null}) unowned open poll and a second poll whose owner is a different user (creatorId from a second saved user, or null). As the signed-in creator call endVoting and reopenVoting on both.
    - expect: Every call returns NOT_FOUND
    - expect: Polls are unchanged

#### 6.3. Reopening an already open poll is a CONFLICT

**File:** `tests/close-and-reveal/auth-reopen-open-poll.spec.ts`

**Steps:**
  1. Fixture: PIZZA open poll owned by creator. Call reopenVoting with closesAt = now + 2 days.
    - expect: CONFLICT with message 'Poll is already open'; closing time unchanged

#### 6.4. Server rejects a past closesAt on reopen

**File:** `tests/close-and-reveal/reopen-server-rejects-past.spec.ts`

**Steps:**
  1. Fixture: seedPoll({creatorId: creator.id, state:'settled', options:[{label:'Tacos', votes:['Priya','Ada']}, {label:'Ramen', votes:['Kai']}]}). Call reopenVoting directly with closesAt one hour in the past, then with closesAt = now.
    - expect: Both calls are rejected (validation error); the poll stays settled and its reveal is unchanged

### 7. Winner reveal

**Seed:** `tests/seed.spec.ts`

#### 7.1. Winner reveal content for the PIZZA poll

**File:** `tests/close-and-reveal/winner-reveal-content.spec.ts`

**Steps:**
  1. Fixture: seedPoll({creatorId: creator.id, state:'settled', title:'Pizza night: what are we ordering?', options:[{label:'Detroit-style', votes:['Priya','Ada','Kai'], suggestedBy:'Priya'}, {label:'Pepperoni', votes:['Noor','Theo']}, {label:'Margherita', votes:['Lena']}, 'Anchovy']}). Open creatorPath.
    - expect: Paragraph with title; h1 'It’s settled.' is the first heading
    - expect: Region 'Winning option': '✓ Winner', h2 'Detroit-style', 'Suggested by Priya', '3 votes · won by 1', 'Backed by' list Priya, Ada, Kai
    - expect: Region 'Full results': Pepperoni '2 votes' backed by Noor, Theo; Margherita '1 vote' backed by Lena; Anchovy 'Nobody took this one'
    - expect: Footer '6 votes in. Closed <date> by Casey Tester.' in browser local time

#### 7.2. Creator view shows no 'You' attribution

**File:** `tests/close-and-reveal/winner-creator-no-you.spec.ts`

**Steps:**
  1. Fixture: settled PIZZA as above. Open creatorPath.
    - expect: Backer chips are Priya, Ada, Kai, Noor, Theo, Lena; the text 'You' and 'You didn’t vote this time.' do not appear
    - expect: 'Reopen voting' is visible

#### 7.3. Attribution appears only after settle

**File:** `tests/close-and-reveal/attribution-hidden-until-settled.spec.ts`

**Steps:**
  1. Fixture: open PIZZA. Capture the getVotePage and getCreatorPoll responses while open.
    - expect: Open responses and DOM contain none of Priya, Ada, Kai, Noor, Theo, Lena as backers (public page says 'Who backed what stays hidden until voting closes.')
  2. Click 'End voting', then fetch getVotePage again.
    - expect: Settled response and the reveal DOM list every backer's name

#### 7.4. Winner card for a tied-looking margin of one with 12 backers lists everyone

**File:** `tests/close-and-reveal/winner-twelve-backers.spec.ts`

**Steps:**
  1. Fixture: settled poll with Tacos votes ['Priya','Ada','Kai','Noor','Theo','Lena','Jonah','Sam','Voter 9','Voter 10','Voter 11','Voter 12'] and Ramen 11 voters (distinct names). Open creatorPath.
    - expect: '12 votes · won by 1'; 12 backer chips are rendered under 'Backed by'
    - expect: Ramen row shows '11 votes' with 11 chips

### 8. Tie and no-vote reveal

**Seed:** `tests/seed.voter.spec.ts`

#### 8.1. Two-way tie reveal

**File:** `tests/close-and-reveal/tie-two-way.spec.ts`

**Steps:**
  1. Fixture: seedPoll({state:'settled', options:[{label:'Cats', votes:['Ann']}, {label:'Dogs', votes:['Bob']}]}). Open votePath.
    - expect: h1 'Tied at 1 votes each.' (observed; see report on singular)
    - expect: Text 'Cats and Dogs finished level. Nobody wins this one — someone’s going to have to flip a coin or choose again.'
    - expect: Region 'Tied options' has two cards each labelled 'Tied' with '1 votes · 50%' and backers Ann / Bob
    - expect: The text 'Winner' appears nowhere; the check mark badge is cocoa not tangerine (no crown)

#### 8.2. Three-way tie wording

**File:** `tests/close-and-reveal/tie-three-way.spec.ts`

**Steps:**
  1. Fixture: settled poll with Tacos ['Priya','Ada'], Ramen ['Kai','Noor'], Burgers ['Theo','Lena'], Pizza ['Sam'].  Open votePath.
    - expect: h1 'Tied at 2 votes each.'; three 'Tied' cards (Tacos, Ramen, Burgers) with their backers; Pizza in 'Full results' with '1 vote'
    - expect: Sentence names all three tied options and says nobody wins (observed implementation joins with ' and ' throughout: 'Tacos and Ramen and Burgers finished level.')
    - expect: No 'Winner' text

#### 8.3. Tie among top options with a lower option

**File:** `tests/close-and-reveal/tie-with-trailing-option.spec.ts`

**Steps:**
  1. Fixture: Cats ['Ann','Cy'], Dogs ['Bob','Di'], Fish ['Eve'], Birds with no votes, settled. Open votePath.
    - expect: 'Tied at 2 votes each.'; Fish '1 vote'; Birds 'Nobody took this one'; footer '5 votes in.'

#### 8.4. Nobody voted reveal

**File:** `tests/close-and-reveal/no-votes-reveal.spec.ts`

**Steps:**
  1. Fixture: settled poll, options 'Tacos' and 'Ramen' with no votes. Open votePath.
    - expect: h1 'Nobody voted.'; no 'Winner' and no 'Tied'; each option row says 'Nobody took this one'
    - expect: Footer '0 votes in. Closed <date> by Casey Tester.'; 'Copy result' and 'Copy link' still present

### 9. Viewer context

**Seed:** `tests/seed.voter.spec.ts`

#### 9.1. A voter sees themselves as 'You' in the backers

**File:** `tests/close-and-reveal/viewer-voter-sees-you.spec.ts`

**Steps:**
  1. Fixture: settled poll, Tacos ['Priya','Ada','Kai'], Ramen ['Noor','Theo'], Burgers ['Lena']. Call asVoter(poll.id, poll.voters[3].token) (Noor) then open votePath.
    - expect: Ramen backers read 'You' and 'Theo' (Noor's own name replaced by 'You')
    - expect: 'You didn’t vote this time.' is not shown; others' names unchanged

#### 9.2. A latecomer sees the full reveal and 'You didn’t vote this time.'

**File:** `tests/close-and-reveal/viewer-latecomer.spec.ts`

**Steps:**
  1. Fixture: same settled poll. Open votePath in a fresh context with empty localStorage (no asVoter).
    - expect: Full reveal with every backer named
    - expect: 'You didn’t vote this time.' is shown; there is no ballot, no name field and no 'Cast my vote'
    - expect: No chip reads 'You'

#### 9.3. Voter who votes before the poll is ended sees 'You' after settle

**File:** `tests/close-and-reveal/viewer-voted-then-settled.spec.ts`

**Steps:**
  1. Fixture: open poll, Tacos ['Priya','Ada'], Ramen ['Kai'], Burgers none. As a fresh visitor enter name 'Zed', choose Burgers, 'Cast my vote', 'Yes, cast it'. The poll is owned by a creator made with the creator fixture in a second browser context; in that context click 'End voting' on creatorPath. Back in the voter's context, reload votePath.
    - expect: Before: 'Vote counted, Zed' and no backer names
    - expect: After: Tacos is the winner with 2 votes; the Burgers row shows '1 vote' backed by 'You'
    - expect: 'You didn’t vote this time.' is absent

#### 9.4. Voter's own token does not leak names on an open poll

**File:** `tests/close-and-reveal/viewer-open-poll-no-names.spec.ts`

**Steps:**
  1. Fixture: open poll with seeded voters. asVoter as Priya and open votePath.
    - expect: Race shows counts, 'YOUR VOTE' marker and the note 'Who backed what stays hidden until voting closes.'
    - expect: No other voter name appears in DOM or in the network response

### 10. Copy actions

**Seed:** `tests/seed.spec.ts`

#### 10.1. Copy result for a winner

**File:** `tests/close-and-reveal/copy-result-winner.spec.ts`

**Steps:**
  1. Grant clipboard-read/write. Fixture: settled PIZZA (Detroit-style 3, Pepperoni 2, Margherita 1; 6 votes). Open creatorPath, click 'Copy result', read navigator.clipboard.readText().
    - expect: Clipboard equals 'Pizza night: what are we ordering? → Detroit-style wins with 3 of 6 votes. http://localhost:3101/p/<id>'
    - expect: The status live region announces 'Result copied'

#### 10.2. Copy link copies only the poll URL and differs from Copy result

**File:** `tests/close-and-reveal/copy-link.spec.ts`

**Steps:**
  1. Same fixture. Click 'Copy result', read clipboard (A). Click 'Copy link', read clipboard (B).
    - expect: B equals 'http://localhost:3101/p/<id>' exactly; status announces 'Link copied'
    - expect: A and B are different strings

#### 10.3. Copy result for a tie

**File:** `tests/close-and-reveal/copy-result-tie.spec.ts`

**Steps:**
  1. Fixture: settled poll 'Tie test' with Cats ['Ann'], Dogs ['Bob']. Open creatorPath, 'Copy result'.
    - expect: Clipboard 'Tie test → Tied at 1 votes each: Cats and Dogs, out of 2 votes. <link>'
    - expect: For a three-way tie the option list is comma-joined without 'and' ('A, B, C') per implementation

#### 10.4. Copy result when nobody voted

**File:** `tests/close-and-reveal/copy-result-no-votes.spec.ts`

**Steps:**
  1. Fixture: settled poll with two unvoted options. 'Copy result'.
    - expect: Clipboard '<title> → No votes were cast. <link>'; status 'Result copied'

#### 10.5. Clipboard failure announces the fallback

**File:** `tests/close-and-reveal/copy-failure-fallback.spec.ts`

**Steps:**
  1. Fixture: settled PIZZA. Before load override navigator.clipboard.writeText to reject (addInitScript). Click 'Copy result' then 'Copy link'.
    - expect: After Copy result: status 'Could not copy. Copy the result by hand.'
    - expect: After Copy link: status 'Could not copy. Copy the link by hand.'

### 11. Reopen

**Seed:** `tests/seed.spec.ts`

#### 11.1. Reopen voting button is owner-only

**File:** `tests/close-and-reveal/reopen-owner-only.spec.ts`

**Steps:**
  1. Fixture: settled PIZZA owned by creator. Open creatorPath, then votePath in a context without the cookie.
    - expect: Owner sees 'Reopen voting'
    - expect: Public page shows only 'Copy result' and 'Copy link', never 'Reopen voting'

#### 11.2. Reopen dialog defaults, focus and dismissal

**File:** `tests/close-and-reveal/reopen-dialog.spec.ts`

**Steps:**
  1. Fixture: settled PIZZA. Open creatorPath, click 'Reopen voting'.
    - expect: Dialog 'Reopen voting?' with text 'This brings the poll back for another round. Choose a new closing time for the crew.'
    - expect: Field 'New closing time' (datetime-local) value equals now + 24h to the minute (observed 2026-10-07T20:07 at 2026-10-06 20:07); min attribute equals now; focus lands on the field
  2. Press Tab and Shift+Tab repeatedly (6 times each).
    - expect: Focus cycles among field, 'Reopen voting', 'Keep it closed' and never reaches the page behind
  3. Press Escape.
    - expect: Dialog closes; poll still settled (h1 'It’s settled.'); focus returns to the 'Reopen voting' trigger
  4. Open the dialog again and click 'Keep it closed'.
    - expect: Dialog closes; poll still settled; default time is re-seeded to now + 24h

#### 11.3. Reopen with a past or current time is refused

**File:** `tests/close-and-reveal/reopen-past-time.spec.ts`

**Steps:**
  1. Fixture: settled PIZZA. Open the dialog, set 'New closing time' to yesterday, click the dialog's 'Reopen voting'.
    - expect: 'Choose a future closing time.' shown in the dialog (aria-describedby reopen-error); dialog stays open; poll still settled
  2. Set the field to the current minute and submit; then clear the field and submit.
    - expect: Same error for the current minute; empty value does not reopen the poll

#### 11.4. Reopen with a valid time returns the poll to open on the creator page

**File:** `tests/close-and-reveal/reopen-restores-open-poll.spec.ts`

**Steps:**
  1. Fixture: settled PIZZA (6 votes). Open creatorPath, open the dialog, keep the default time, confirm.
    - expect: Page shows 'Voting open' and 'Closes tomorrow at <time>' matching the chosen time
    - expect: Race shows Detroit-style 'In the lead' '3 of 6 votes · ahead by 3', Pepperoni '2 votes', Margherita '1 vote' (previous votes intact)
    - expect: 'End voting' button back; no backer names anywhere; 'Copy result' and 'Reopen voting' gone

#### 11.5. Reopened poll: public page and dashboard

**File:** `tests/close-and-reveal/reopen-public-and-dashboard.spec.ts`

**Steps:**
  1. Fixture: settled poll, Detroit-style ['Priya','Ada','Kai'], Pepperoni ['Noor','Theo'], Margherita ['Lena']. Reopen via UI. Then open votePath (a) fresh context, (b) asVoter as Noor (own context, do not clear localStorage), and /dashboard.
    - expect: (a) Ballot with name field and 'Cast my vote' and header 'VOTING OPEN · CLOSES <new time>'
    - expect: (b) Live race for the previous voter with 'YOUR VOTE' marker, no names
    - expect: Dashboard: '1 open · 0 settled', poll back under open with the new close time
  2. In (a) cast a vote for Margherita as 'Yan' and confirm.
    - expect: 'Vote counted, Yan'; total reads '7 votes'; creator page shows 7 votes

#### 11.6. Reopen then end again reflects added votes

**File:** `tests/close-and-reveal/reopen-then-end-again.spec.ts`

**Steps:**
  1. Fixture: settled poll Tacos ['Priya','Ada'], Ramen ['Kai']. Reopen via UI; as fresh voters 'Yan' and 'Zed' vote Ramen; creator clicks 'End voting'.
    - expect: Reveal is now a Ramen win: 'Ramen' Winner '3 votes · won by 1', backers Kai, Yan, Zed; Tacos '2 votes' backed by Priya, Ada
    - expect: Footer '5 votes in. Closed <date> by Casey Tester.' with the new timestamp

#### 11.7. Reopened poll carries the new deadline and re-enters auto-close later

**File:** `tests/close-and-reveal/reopen-new-deadline.spec.ts`

**Steps:**
  1. Fixture: settled poll. Reopen with closing time now + 3 days (set the datetime-local value).
    - expect: Creator page label reads the new date, e.g. 'Closes <weekday/date> at <time>' for the chosen value; not the old stored deadline
    - expect: Public page header 'VOTING OPEN · CLOSES <MON D> AT <time>' matches; a direct getVotePage returns status open (cannot be waited out; auto-close at the new deadline is covered via the expired fixture)

### 12. Failure handling

**Seed:** `tests/seed.spec.ts`

#### 12.1. Reopen request failure keeps the dialog and the poll settled

**File:** `tests/close-and-reveal/failure-reopen-500.spec.ts`

**Steps:**
  1. Fixture: settled PIZZA. page.route the reopenVoting tRPC call to fulfil 500. Open dialog, confirm with default time.
    - expect: Dialog stays open with 'Could not reopen voting. Try again.'
    - expect: Poll remains settled in the DB and in the UI; retry after unrouting succeeds

#### 12.2. End voting request failure keeps the poll open

**File:** `tests/close-and-reveal/failure-end-voting-500.spec.ts`

**Steps:**
  1. Fixture: open PIZZA. page.route the endVoting tRPC call to fulfil 500. Click 'End voting'.
    - expect: Status message 'Could not end voting. Try again.'
    - expect: Race, 'Voting open' and 'End voting' still shown; poll status open in DB; retry after unrouting settles it

### 13. Motion and responsive

**Seed:** `tests/seed.voter.spec.ts`

#### 13.1. Entrance plays once per session and not under reduced motion

**File:** `tests/close-and-reveal/motion-once-per-session.spec.ts`

**Steps:**
  1. Fixture: settled poll. Spy on Element.prototype.animate via addInitScript. First visit votePath.
    - expect: animate called once with an opacity 0->1, translateY 8px->0 keyframe (500ms); sessionStorage key tiebreak:revealed:<shareUrl> set
  2. Reload in the same tab, then open the poll in a context with reducedMotion: 'reduce'.
    - expect: No animate call on the repeat visit or under reduced motion; reveal fully visible immediately

#### 13.2. Reading order and result conveyed in text

**File:** `tests/close-and-reveal/reading-order-and-text-result.spec.ts`

**Steps:**
  1. Fixture: settled winner poll and a settled tie poll. Inspect the accessibility snapshot of each.
    - expect: h1 ('It’s settled.' / 'Tied at N votes each.') is the first heading, preceded only by the title paragraph; one h1 on the page
    - expect: Outcome is stated by text ('✓ Winner', 'Tied', counts) not colour alone; check mark badge is aria-hidden

#### 13.3. Reveal has no horizontal scroll at 320px and 375px

**File:** `tests/close-and-reveal/responsive-reveal.spec.ts`

**Steps:**
  1. For viewports 320x700 and 375x700 open: (a) winner with 12 backers, (b) two-way tie, (c) settled poll with 60-character option labels and title.
    - expect: document.documentElement.scrollWidth <= innerWidth in each; long labels wrap; chips wrap; Copy buttons remain reachable

### 14. Motion and responsive (creator dialog)

**Seed:** `tests/seed.spec.ts`

#### 14.1. Reopen dialog is usable at 320px

**File:** `tests/close-and-reveal/responsive-reopen-dialog.spec.ts`

**Steps:**
  1. Fixture: settled PIZZA. At 320x568 open the dialog.
    - expect: Dialog fits within the viewport (no horizontal scroll), field and both buttons visible and tappable (min height >= 44px) without clipping; confirm reopens the poll

### 15. Known gaps

**Seed:** `tests/seed.spec.ts`

#### 15.1. [KNOWN GAP] Long backer lists are not summarised

**File:** `tests/close-and-reveal/known-gap-backer-summary.spec.ts`

**Steps:**
  1. Fixture: settled poll, Tacos with 5 backers ['Priya','Ada','Kai','Noor','Theo'], Ramen 1. Open creatorPath.
    - expect: SPEC: a long list is summarised, e.g. 'Priya, Ada, Kai + 2 more backed it'
    - expect: Today: all five names render as individual chips under 'Backed by' (no '+ 2 more' text)

#### 15.2. [KNOWN GAP] Dashboard settled cards are not links

**File:** `tests/close-and-reveal/known-gap-dashboard-settled-not-links.spec.ts`

**Steps:**
  1. Fixture: settled PIZZA owned by creator. Open /dashboard, inspect the SETTLED card.
    - expect: SPEC: the creator can open the reveal / Reopen from the card
    - expect: Today: the card has no link or button inside main (verified: zero anchors); the reveal is reachable only by typing /polls/<id>

#### 15.3. [KNOWN GAP] Seeded sample polls copy the stored mock address

**File:** `tests/close-and-reveal/known-gap-copy-mock-origin.spec.ts`

**Steps:**
  1. Fixture: settled poll with explicit shareUrl in the DB 'https://tiebreak.test/p/<id>' (update the row after seedPoll). Click 'Copy link' and 'Copy result'.
    - expect: SPEC: copied links use the real app origin
    - expect: Today: clipboard contains 'tiebreak.test/p/<id>' (stored shareUrl); polls created via /polls/new copy http://localhost:3101/p/<id>

#### 15.4. [KNOWN GAP] Settled creator page lacks a 'Voting ended' confirmation and keeps scaffold header

**File:** `tests/close-and-reveal/known-gap-no-voting-ended-confirmation.spec.ts`

**Steps:**
  1. Fixture: open PIZZA. Click 'End voting'.
    - expect: SPEC: a 'Voting ended' confirmation is announced
    - expect: Today: no 'Voting ended' text appears (status set after the view switched), and the leftover scaffold header (Home / Dashboard links and account button) remains above the reveal banner

#### 15.5. [KNOWN GAP] Reveal has no skip link and a static page title

**File:** `tests/close-and-reveal/known-gap-no-skip-link-or-title.spec.ts`

**Steps:**
  1. Fixture: settled winner poll. Open votePath and press Tab once; read document.title.
    - expect: SPEC: a skip link is first focusable and the title reflects the outcome
    - expect: Today: first Tab stop is 'Copy result'; no 'Skip to content' link; title stays the generic 'Cast your vote · <id> · Tiebreak' (not outcome-specific)

#### 15.6. [KNOWN GAP] Winner card always says 'votes'

**File:** `tests/close-and-reveal/known-gap-winner-singular.spec.ts`

**Steps:**
  1. Fixture: settled poll, Tacos ['Priya'], Ramen none. Open creatorPath.
    - expect: SPEC: '1 vote · won by 1'
    - expect: Today: reads '1 votes · won by 1' (the same pluralisation flaw affects Tied cards: '1 votes · 50%')
