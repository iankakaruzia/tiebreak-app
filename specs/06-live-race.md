# Live Race

## Application Overview

Live results ("the race") for Tiebreak, shown to the creator at /polls/<id> and to a voter at /p/<id> only after they have voted. Both views show an honest leader card (percentage always paired with its count, one tick per voter), a pack of trailing options with bars relative to the leader, ties spelled out in words, "Suggested by" credits, no attribution while the poll is open, and a 5-second refetch with a throttled polite live region.

Conventions for every scenario:
- App origin is http://localhost:3101 (Playwright baseURL). Every scenario starts from a fresh state: seed its own poll with `seedPoll` from tests/fixtures.ts. Creator scenarios use `creator` and pass `creatorId: creator.id, creatorName: creator.name`. Voter scenarios use `asVoter(poll.id, poll.voters[i].token)` to make the browser one of the seeded voters (voters are numbered in cast order, option by option; with default names they are Priya, Ada, Kai, Noor, Theo, Lena, Jonah, Sam, then "Voter 9" ...).
- "Pizza state" = poll "Pizza night: what are we ordering?" with options Detroit-style 3 votes (suggestedBy "Priya"), Pepperoni 2, Margherita 1 (6 voters: voters[0..2] backed Detroit-style, voters[3..4] Pepperoni, voters[5] Margherita), plus pending suggestion "Just order salads" by Sam when stated. Expected on the creator view: 50% / "3 of 6 votes · ahead by 1", Pepperoni 33% "2 votes", Margherita 17% "1 vote", "6 votes in — still anyone’s game".
- Locators observed in the real UI: leader card is `region "Leading option"`, pack is `region "Other options"` (a `list` of `listitem`s; absent when nobody trails), tally is `data-testid="tally"` (aria-hidden), share strip is `region "Share"`, creator status line is a `role=status` paragraph, the race announcer is the only `p[aria-live="polite"]` (class sr-only).
- Timing: both views refetch every 5 s while the poll is open. Use `page.clock.install()` before `goto` and `page.clock.runFor(5000)` to advance refetches and the 20 s announcement throttle; never use real waits except where a scenario says the server clock matters (poll closing).
- Another voter is simulated either in a second tab of the same context (creator scenarios; casting through the UI: type name, pick "Face 1", pick "Peach", pick option, "Cast my vote", then "Yes, cast it") or in `browser.newContext()` when the first context holds an `asVoter` token (the init script re-applies the token on every navigation).
- Percentages are `Math.round(votes / distinctVoters * 100)`, computed per option, never normalised to 100. A voter counts once; votes on options that are not on the ballot (pending/declined) do not count toward the total.
- Verification status: the Pizza state creator view and a first-time voter casting their vote (Margherita) were exercised live; everything else is derived from source (packages/api/src/race.ts, apps/web/src/race/*, creator-poll.tsx, voter-race.tsx) and the requirement docs.
- Fixture caveat: `seedPoll` sets each voter avatar seed equal to the voter's name, so avatar seeds in crew data and avatar URLs (inline styles) contain voter names in test data. Assert on visible text, accessible names, and the `race` portion of API responses, not on style attributes or the crew avatar seeds.

## Test Scenarios

### 1. Leader and tally

**Seed:** `tests/seed.spec.ts`

#### 1.1. Single leader shows label, name and percentage with its count

**File:** `tests/live-race/single-leader-with-count.spec.ts`

**Steps:**
  1. Seed Pizza state (Detroit-style 3, Pepperoni 2, Margherita 1, 6 voters) owned by the creator, with no pending suggestion. Open `creator.creatorPath`.
    - expect: `region "Leading option"` shows the label "In the lead" (as a corner ribbon), heading "Detroit-style" and the chip "Suggested by Priya"
    - expect: The leader card shows "50%" and, with it, the text "3 of 6 votes · ahead by 1"
    - expect: The score line reads "6 votes in — still anyone’s game"
  2. Collect every text node on the page that matches /\d+%/ (leader card plus pack rows).
    - expect: Each percentage has its count in the same card or row: "50%" with "3 of 6 votes", "33%" with "2 votes", "17%" with "1 vote"
    - expect: No percentage appears anywhere without an adjacent vote count
  3. Check that no element on the page describes the leader as winning, final or settled.
    - expect: Wording is live and provisional ("In the lead", "ahead by 1"); the words "wins" and "winner" do not appear

#### 1.2. Tally draws one tick per voter, lit for the leader's votes

**File:** `tests/live-race/tally-one-tick-per-voter.spec.ts`

**Steps:**
  1. Seed Pizza state (6 voters, leader Detroit-style with 3). Open the creator view and locate `getByTestId('tally')` inside `region "Leading option"`.
    - expect: The tally is `aria-hidden="true"` (decorative)
    - expect: It contains exactly 6 tick elements (one per voter) and exactly 3 of them are lit (class `bg-butter`), the other 3 unlit (`bg-tangerine-deep`)
    - expect: The lit ticks come first, left to right
  2. Measure the tally and each tick with `boundingBox()`.
    - expect: The tally is not one full-width filled bar: no single child spans the whole tally width; the ticks are 6 separate, equal-width elements with gaps between them
  3. Seed a second poll: Tacos 4, Ramen 1 (5 voters) and open it.
    - expect: 5 ticks, 4 lit; the card reads "80%" and "4 of 5 votes · ahead by 3"; the score line says "5 votes in — Tacos is pulling ahead"

#### 1.3. Tally switches from ticks to a meter past 20 voters

**File:** `tests/live-race/tally-ticks-to-meter-at-21.spec.ts`

**Steps:**
  1. Seed Tacos 11, Ramen 9 (exactly 20 voters) owned by the creator and open the creator view.
    - expect: `getByTestId('tally')` contains 20 tick spans, 11 lit
    - expect: Leader card shows "55%" and "11 of 20 votes · ahead by 2"
  2. In the same test seed a second poll Tacos 11, Ramen 10 (21 voters) and open it.
    - expect: The tally has no tick spans: it is a single track with one inner fill element whose inline width is 11/21 = ~52.38%
    - expect: The leader card shows "52%" and "11 of 21 votes · ahead by 1"; the score line says "21 votes in — still anyone’s game"
    - expect: The tally is still `aria-hidden` and the numbers are available in text
  3. Repeat the 21-voter check on the voter view using `asVoter(poll.id, poll.voters[0].token)` and open `/p/<id>`.
    - expect: Same single meter (no ticks), "52%" and "11 of 21 votes" with "ahead by 1"

#### 1.4. A single voter reads in correct singulars

**File:** `tests/live-race/one-voter-singulars.spec.ts`

**Steps:**
  1. Seed Tacos 1, Ramen 0, Burgers 0 (1 voter) owned by the creator and open the creator view.
    - expect: Leader card: "In the lead", "Tacos", "100%", "1 of 1 vote · ahead by 1" (singular "vote", not "votes")
    - expect: Score line reads "1 vote in — still anyone’s game"
    - expect: The tally has exactly 1 tick and it is lit
    - expect: Crew line reads "1 of your crew voted · last one …"
    - expect: Pack rows Ramen and Burgers show "0%" and "0 votes"

#### 1.5. Percentages are whole numbers from distinct voters

**File:** `tests/live-race/percentages-whole-numbers.spec.ts`

**Steps:**
  1. Seed Tacos 4, Ramen 3, Burgers 1 (8 voters) owned by the creator and open the creator view.
    - expect: Leader "50%" with "4 of 8 votes · ahead by 1"
    - expect: Ramen "38%" (37.5 rounded) and "3 votes"; Burgers "13%" (12.5 rounded) and "1 vote"
    - expect: No decimal points anywhere; the shown percentages sum to 101 and are not adjusted to 100
  2. Seed Tacos 5, Ramen 1, Burgers 1 (7 voters) and open it.
    - expect: "71%", "14%", "14%" (sum 99), each with its count; the header total counts 7 voters, not 7 vote rows from any other source

### 2. Pack

**Seed:** `tests/seed.spec.ts`

#### 2.1. Trailing options are listed by votes descending with percent and count text

**File:** `tests/live-race/pack-descending-order.spec.ts`

**Steps:**
  1. Seed Tacos 5, Ramen 3, Burgers 2, Sushi 1 (11 voters), with option display order Sushi, Burgers, Ramen, Tacos, owned by the creator. Open the creator view.
    - expect: Leader card is Tacos: "45%", "5 of 11 votes · ahead by 2"
    - expect: `region "Other options"` lists exactly 3 rows in this order: Ramen "27%" "3 votes", Burgers "18%" "2 votes", Sushi "9%" "1 vote"
    - expect: Singular "1 vote" for Sushi and plural "votes" for the others
  2. Open the same poll as a voter with `asVoter(poll.id, poll.voters[0].token)` (a voter whose option is Sushi: use the voter whose `optionLabel` is Sushi).
    - expect: Voter view lists the same rows in the same order; each row shows its percent on the label line and "N votes" next to its bar

#### 2.2. Pack bars are sized relative to the leader, not to the total

**File:** `tests/live-race/pack-bars-relative-to-leader.spec.ts`

**Steps:**
  1. Seed Tacos 5, Ramen 3, Burgers 2, Sushi 1, Pho 0 (11 voters) owned by the creator. Open the creator view and read `style.width` of each `[data-bar]` in `region "Other options"`.
    - expect: Ramen bar width is exactly 60% (3 of the 5-vote leader), Burgers 40%, Sushi 20%, Pho 0%
    - expect: The widths are not the percent-of-total values (27%, 18%, 9%)
    - expect: The leader's own tally is separate; no pack bar is 100% wide
  2. Seed Tacos 10, Ramen 1 and open the creator view.
    - expect: Ramen bar width is 10%; its text reads "9%" and "1 vote"
  3. Open the first poll on the voter view using the token of a Sushi voter.
    - expect: Voter bars use the same relative widths (60%, 40%, 20%, 0%)

### 3. Ties and zero states

**Seed:** `tests/seed.spec.ts`

#### 3.1. Two options tied for the lead are both shown and described in words

**File:** `tests/live-race/tie-for-lead-two-way.spec.ts`

**Steps:**
  1. Seed Tacos 2, Ramen 2, Burgers 1 (5 voters) owned by the creator and open the creator view.
    - expect: Leader card label is "Tied for the lead" and it contains two headings, "Tacos" and "Ramen"
    - expect: Card text reads "40%" and "Tied at 2 votes each · 40% each of 5 votes"
    - expect: Score line reads "5 votes in — it’s a dead heat"
    - expect: The tally has 5 ticks with 4 lit (the leaders' union of backers)
    - expect: Burgers is the only pack row ("20%", "1 vote") and has no "Tied with" text; "In the lead" does not appear

#### 3.2. Three options tied for the lead

**File:** `tests/live-race/tie-for-lead-three-way.spec.ts`

**Steps:**
  1. Seed Tacos 2, Ramen 2, Burgers 2 (6 voters) owned by the creator and open the creator view.
    - expect: "Tied for the lead" with three headings Tacos, Ramen, Burgers in the leader card
    - expect: "33%" and "Tied at 2 votes each · 33% each of 6 votes"
    - expect: `region "Other options"` is not rendered (nobody trails)
    - expect: Score line reads "6 votes in — it’s a dead heat"; the tally shows 6 ticks, all lit

#### 3.3. Ties inside the pack name the other tied options

**File:** `tests/live-race/tie-in-pack.spec.ts`

**Steps:**
  1. Seed Tacos 6, Ramen 2, Burgers 2, Sushi 1, Pho 1, Dumplings 1 (13 voters) owned by the creator and open the creator view.
    - expect: Leader card is a single leader: "In the lead", Tacos, "46%", "6 of 13 votes · ahead by 4"
    - expect: Ramen row shows "Tied with Burgers" and Burgers row shows "Tied with Ramen" (each "15%" "2 votes")
    - expect: Sushi row shows "Tied with Pho and Dumplings", Pho row "Tied with Sushi and Dumplings", Dumplings row "Tied with Sushi and Pho" (each "8%" "1 vote")
    - expect: Tied rows keep display order among themselves (no tie is broken)

#### 3.4. Zero-vote options are not described as tied

**File:** `tests/live-race/zero-vote-options-not-tied.spec.ts`

**Steps:**
  1. Seed Tacos 3, Ramen 0, Burgers 0 (3 voters) owned by the creator and open the creator view.
    - expect: Leader card "In the lead", Tacos, "100%", "3 of 3 votes · ahead by 3"; score "3 votes in — Tacos is pulling ahead"
    - expect: Ramen and Burgers rows each read "0%" and "0 votes" with an empty bar (0% width)
    - expect: Neither row contains "Tied with"; "Tied for the lead" does not appear

#### 3.5. Zero votes shows an honest empty race

**File:** `tests/live-race/zero-votes-empty-race.spec.ts`

**Steps:**
  1. Seed Tacos 0, Ramen 0, Burgers 0 owned by the creator and open the creator view.
    - expect: Leader card label is "No votes yet", heading "Nobody has voted yet", and the line "Share the link to get the race going."
    - expect: The score line reads "No votes yet"; the crew line reads "Nobody has voted yet."
    - expect: There is no tally (`getByTestId('tally')` count is 0), no leader name, no "In the lead", no "Tied for the lead", and the leader card has no percentage or "ahead by" text
    - expect: Pack rows, if shown, only read "0%" with "0 votes" and never "Tied with" (from source the pack still lists all three options at 0%; confirm and flag if the product expects no percentages at all)

### 4. Suggested options

**Seed:** `tests/seed.spec.ts`

#### 4.1. Suggested options carry their suggester in the lead and in the pack

**File:** `tests/live-race/suggested-by-in-lead-and-pack.spec.ts`

**Steps:**
  1. Seed Detroit-style 3 (suggestedBy Priya), Pepperoni 2, Margherita 1 (suggestedBy Noor) owned by the creator. Open the creator view.
    - expect: `region "Leading option"` contains "Suggested by Priya"
    - expect: In `region "Other options"` the Margherita row contains "Suggested by Noor" and the Pepperoni row has no "Suggested by" text
  2. Open `/p/<id>` as `asVoter(poll.id, poll.voters[0].token)`.
    - expect: The voter view shows "Suggested by Priya" on the leader and "Suggested by Noor" on the Margherita row, and none on Pepperoni

#### 4.2. Pending and declined suggestions never appear in the race

**File:** `tests/live-race/pending-declined-excluded.spec.ts`

**Steps:**
  1. Seed Detroit-style 3, Pepperoni 2, "Just order salads" (suggestedBy Sam, status pending, with 2 stale votes), "Pineapple" (suggestedBy Lena, status declined, with 1 stale vote). Open the creator view.
    - expect: Leader card shows "3 of 5 votes" (stale votes on non-ballot options are ignored; total is 5 voters) and "60%"
    - expect: The pack lists only Pepperoni; "Just order salads" and "Pineapple" are absent from `region "Leading option"` and `region "Other options"`
    - expect: "Just order salads" appears only in the separate moderation card (`region "Suggestion from Sam"`: "Sam suggested: “Just order salads”"); "Pineapple" appears nowhere on the page
    - expect: The tally has 5 ticks
  2. Open `/p/<id>` as `asVoter(poll.id, poll.voters[0].token)`.
    - expect: Voter view shows "Live · 5 votes in"; neither "Just order salads" nor "Pineapple" appears anywhere

#### 4.3. An approved suggestion with no votes appears in the pack at 0 votes

**File:** `tests/live-race/approved-suggestion-zero-votes.spec.ts`

**Steps:**
  1. Seed Detroit-style 3, Pepperoni 2, "Garden salad" (suggestedBy Sam, status approved, 0 votes) owned by the creator. Open the creator view.
    - expect: Pack rows in order: Pepperoni "40%" "2 votes", then Garden salad "0%" "0 votes" with "Suggested by Sam" and an empty bar
    - expect: Totals are unchanged by the zero-vote option: "3 of 5 votes · ahead by 1", "5 votes in"
    - expect: Garden salad has no "Tied with" text

### 5. No attribution while open (creator)

**Seed:** `tests/seed.spec.ts`

#### 5.1. Creator view never shows who voted for what

**File:** `tests/live-race/creator-no-attribution.spec.ts`

**Steps:**
  1. Seed Tacos ["Ada","Kai"], Ramen ["Noor"], Burgers [] (voters named Ada, Kai, Noor) owned by the creator. Open the creator view.
    - expect: The crew strip shows only faces (decorative) and the count text "3 of your crew voted · last one N minutes ago"
  2. Read the page's visible text, all `aria-label`/`title`/`alt` attributes and the accessibility snapshot.
    - expect: None of "Ada", "Kai", "Noor" appears anywhere; no option row, tooltip or hover state lists backers
  3. Hover and focus the leader card, each pack row and the crew avatars.
    - expect: No tooltip, popover or expanded panel names voters

#### 5.2. getCreatorPoll response carries counts but no voter names per option

**File:** `tests/live-race/creator-response-no-voter-names.spec.ts`

**Steps:**
  1. Seed Tacos ["Ada","Kai"], Ramen ["Noor"], Burgers [] owned by the creator. Use `page.waitForResponse` for the `polls.getCreatorPoll` tRPC call and open the creator view.
    - expect: Response status is 200
  2. Parse the JSON and inspect `race` (lead, pack) and `crew`.
    - expect: Each race option has only id, label, votes, percent, relativeToLeader, suggestedBy, tiedWith, mine (and the lead has aheadBy/backers/votesEach counts)
    - expect: `JSON.stringify(race)` contains none of "Ada", "Kai", "Noor", "voterName", "voterToken" or the `e2e-voter-` token prefix
    - expect: `crew` has only count, recent (avatars) and lastCastAt
    - expect: Note: do not assert on `crew.recent[].seed` in seeded data because the fixture uses voter names as avatar seeds

### 6. Creator view

**Seed:** `tests/seed.spec.ts`

#### 6.1. Creator header, live status, crew strip and End voting are present

**File:** `tests/live-race/creator-header-and-status.spec.ts`

**Steps:**
  1. Seed Pizza state owned by the creator. Open `creator.creatorPath` (reach it from /dashboard via "View live results").
    - expect: Pills "Voting open" and "Closes tomorrow at …" (matches /^Closes /)
    - expect: Heading level 1 "Pizza night: what are we ordering?"; a visually hidden level-2 heading "The race"
    - expect: Crew line "6 of your crew voted · last one N minutes ago" (about 55 minutes with the fixture's timestamps; assert /last one \d+ minutes? ago/)
    - expect: Text "Live — updates as votes land" and the score line "6 votes in — still anyone’s game"
    - expect: `region "Share"` contains a button "End voting" (assert presence only; its behaviour belongs to another plan)

#### 6.2. Score line mood follows the lead margin

**File:** `tests/live-race/creator-score-line-mood.spec.ts`

**Steps:**
  1. Seed Tacos 3, Ramen 1 (lead of exactly 2) owned by the creator and open the creator view.
    - expect: Score line reads "4 votes in — still anyone’s game" (margin of 2 is still close); card says "ahead by 2"
  2. Seed Tacos 4, Ramen 1 (lead of 3) and open it.
    - expect: Score line reads "5 votes in — Tacos is pulling ahead"; card says "ahead by 3"
  3. Seed Tacos 2, Ramen 2 and open it.
    - expect: Score line reads "4 votes in — it’s a dead heat"

#### 6.3. Share strip shows the real origin and Copy link copies it

**File:** `tests/live-race/creator-copy-link.spec.ts`

**Steps:**
  1. Grant `clipboard-read` and `clipboard-write` to the context. Seed Pizza state owned by the creator and open the creator view.
    - expect: `region "Share"` reads "Anyone with the link can vote: localhost:3101/p/<id>" (the real origin, not a placeholder)
  2. Click "Copy link".
    - expect: `navigator.clipboard.readText()` equals `http://localhost:3101/p/<id>`
    - expect: The status paragraph (`role=status`) reads "Link copied"

### 7. Voter view

**Seed:** `tests/seed.voter.spec.ts`

#### 7.1. A voter who has not voted gets the ballot and no counts

**File:** `tests/live-race/voter-not-voted-sees-no-counts.spec.ts`

**Steps:**
  1. Seed Detroit-style 3, Pepperoni 2, Margherita 1 (creatorName Morgan). As a fresh visitor with empty localStorage, capture the `polls.getVotePage` response and open `poll.votePath`.
    - expect: The ballot shows radios Detroit-style, Pepperoni, Margherita and the disabled "Cast my vote" button
    - expect: The response has `race: null`, `reveal: null`, `alreadyVoted: false`
  2. Search the page for "In the lead", "votes in", "%", "Live ·" and select an option without casting.
    - expect: None of them appear; no counts are exposed before voting
    - expect: Advance the page clock by 15 s: no further `getVotePage` request is made (the ballot never polls)

#### 7.2. After casting, the voter sees the receipt and live header

**File:** `tests/live-race/voter-after-cast-receipt.spec.ts`

**Steps:**
  1. Seed Detroit-style 3, Pepperoni 2, Margherita 1. Open `poll.votePath`; type "Zed" in "Your name", select "Face 1", "Peach", radio "Margherita", click "Cast my vote", then "Yes, cast it".
    - expect: Page title becomes "You voted · Pizza night: what are we ordering? · Tiebreak"
    - expect: `region "Your vote"` has focus and reads "Vote counted, Zed" and "You picked Margherita"
    - expect: Heading level 1 is the poll title; header reads "Live · 7 votes in" and "Closes <date> at <time>"
  2. Read the leader card and pack.
    - expect: "In the lead", Detroit-style "43%", "3 of 7 votes · ahead by 1", chip "Suggested by Priya"
    - expect: Pepperoni "29%" "2 votes" with "Tied with Margherita"; Margherita "29%" "2 votes" with "Tied with Pepperoni" and a chip "Your vote"
    - expect: The tally has 7 ticks, 3 lit

#### 7.3. "Your vote" chip marks the backed option whether it leads or trails

**File:** `tests/live-race/voter-your-vote-chip.spec.ts`

**Steps:**
  1. Seed Pizza-state options (Detroit-style 3, Pepperoni 2, Margherita 1) without a creator. Open `poll.votePath`, then set localStorage `tiebreak:voter:<id>` to `poll.voters[0].token` (a Detroit-style voter) and reload.
    - expect: Receipt reads "You backed Detroit-style" and "Votes are final. The race is still on."
    - expect: Exactly one chip "Your vote" is inside `region "Leading option"` and none inside `region "Other options"`
  2. Set localStorage `tiebreak:voter:<id>` to `poll.voters[5].token` (the Margherita voter) and reload.
    - expect: Receipt reads "You backed Margherita"
    - expect: The chip "Your vote" is on the Margherita pack row, and none in the leader card

#### 7.4. Voter note keeps attribution hidden and Copy link nudges the page URL

**File:** `tests/live-race/voter-note-and-copy-link.spec.ts`

**Steps:**
  1. Grant clipboard permissions. Seed Pizza-state options (no suggester) and call `asVoter(poll.id, poll.voters[0].token)`. Open `poll.votePath`.
    - expect: Text "Who backed what stays hidden until voting closes. Then the whole board opens up." is visible
    - expect: None of the other seeded voter names (Ada, Kai, Noor, Theo, Lena) appear on the page
  2. Click "Copy link · nudge the stragglers".
    - expect: Clipboard text equals `http://localhost:3101/p/<id>` (the page URL)
    - expect: A `role=status` paragraph reads "Link copied"
    - expect: The sr-only `p[aria-live="polite"]` race region is unchanged by the copy

#### 7.5. Voter numbers, ticks and tie wording match the creator's

**File:** `tests/live-race/voter-honest-numbers.spec.ts`

**Steps:**
  1. Seed Pizza state (without a creator) and use `asVoter(poll.id, poll.voters[0].token)`. Open `poll.votePath`.
    - expect: "Live · 6 votes in"; leader "In the lead" Detroit-style "50%" and "3 of 6 votes" with "ahead by 1" on the next line (an sr-only " · " separates them for assistive tech)
    - expect: Tally has 6 ticks, 3 lit; Pepperoni "33%" "2 votes" bar width 66.67%; Margherita "17%" "1 vote" bar width 33.33%
    - expect: No percentage appears without its count
  2. Seed Tacos 2, Ramen 2, Burgers 1 and open it as a Tacos voter.
    - expect: "Tied for the lead", Tacos and Ramen headings, "Tied at 2 votes each · 40% each of 5 votes"; Burgers has no "Tied with"

#### 7.6. getVotePage response for a voter has counts but no other voters' names

**File:** `tests/live-race/voter-response-no-voter-names.spec.ts`

**Steps:**
  1. Seed Tacos ["Ada","Kai"], Ramen ["Noor"]. Use `asVoter` with Ada's token and capture the `polls.getVotePage` response while opening `poll.votePath`.
    - expect: `race` is present with counts; `reveal` is null
  2. Inspect the JSON.
    - expect: "Kai" and "Noor" appear nowhere in the response, nor any `voterToken`/`voterName` per option
    - expect: "Ada" appears only inside the viewer's own `me` object
    - expect: The page text and accessibility tree contain none of the other voters' names

### 8. Live updates and announcements

**Seed:** `tests/seed.spec.ts`

#### 8.1. A new vote reaches an open creator view without reload and reorders rows

**File:** `tests/live-race/creator-live-vote-and-lead-change.spec.ts`

**Steps:**
  1. Seed Pizza state owned by the creator. Call `page.clock.install()`, open the creator view and set `window.__marker = 1`. Open a second tab in the same context on `/p/<id>` and cast as a new voter "Zed" for Pepperoni (Pepperoni 3, Detroit-style 3, Margherita 1). Return to the first tab and `runFor(5000)`.
    - expect: Leader card becomes "Tied for the lead" with both Detroit-style and Pepperoni; "7 votes in — it’s a dead heat"; "Tied at 3 votes each · 43% each of 7 votes"
    - expect: `window.__marker` is still 1 (no reload or navigation)
  2. In the second tab clear localStorage, reload and cast as "Quinn" for Pepperoni (Pepperoni 4). Return to the first tab and `runFor(5000)`.
    - expect: Leader card is now Pepperoni "In the lead", "4 of 8 votes · ahead by 1", "50%"
    - expect: Pack order is Detroit-style ("38%", "3 votes", bar width 75%) then Margherita ("13%", "1 vote", bar width 25%); rows reordered with no reload
    - expect: Crew line reads "8 of your crew voted · last one …"

#### 8.2. An open voter view updates with votes and a newly approved suggestion

**File:** `tests/live-race/voter-live-vote-and-approved-suggestion.spec.ts`

**Steps:**
  1. Seed Pizza state owned by the creator with pending suggestion "Just order salads" by Sam. Call `asVoter(poll.id, poll.voters[0].token)`, `page.clock.install()`, and open `/p/<id>` in the first tab (race visible, "Live · 6 votes in"). Open the creator view in a second tab of the same context.
    - expect: Voter view lacks "Just order salads"
  2. In the second tab click "Add it" on the Sam suggestion. Return to the first tab and `runFor(5000)`.
    - expect: Second tab status says "Just order salads added to the ballot with 0 votes"
    - expect: First tab pack gains a row "Just order salads" with "Suggested by Sam", "0%", "0 votes"; "Live · 6 votes in" is unchanged
  3. From `browser.newContext()` cast as a new voter for Margherita (Margherita 2). In the first tab `runFor(5000)`.
    - expect: Header reads "Live · 7 votes in"
    - expect: Pepperoni and Margherita both show "2 votes" with "Tied with" naming each other; no reload happened

#### 8.3. Live refresh leaves focus, scroll position and numeral layout alone

**File:** `tests/live-race/refresh-keeps-focus-and-layout.spec.ts`

**Steps:**
  1. Seed Pizza state owned by the creator. Set the viewport to 1280x400, `page.clock.install()`, open the creator view, focus the "Copy link" button and scroll the window to the bottom. Record `document.activeElement`, `scrollY` and the bounding box of the leader percentage.
    - expect: Button is focused; `scrollY` > 0
  2. From `browser.newContext()` cast a vote for Detroit-style, then `runFor(5000)` in the first page.
    - expect: Numbers update ("7 votes in", "57%", "4 of 7 votes · ahead by 2")
    - expect: `document.activeElement` is still the "Copy link" button and `scrollY` is unchanged
    - expect: Computed `font-variant-numeric` of the percentage, vote counts and score line includes `tabular-nums`
    - expect: The leader percentage and counts keep their baseline position (no horizontal jump of neighbouring elements)

#### 8.4. The race announces meaningful changes through one polite live region, at most once per 20 seconds

**File:** `tests/live-race/announcement-single-region-throttled.spec.ts`

**Steps:**
  1. Seed Pizza state owned by the creator. `page.clock.install()` then open the creator view. Count `[aria-live="polite"]` elements and read them; attach a MutationObserver to the announcer.
    - expect: Exactly one `p[aria-live="polite"]` exists and it is empty on first load (no announcement of the starting state)
    - expect: The `role=status` paragraphs are empty and stay empty during the test (they do not carry race news)
  2. From `browser.newContext()` cast one vote for Detroit-style, then `runFor(5000)`.
    - expect: The region reads "Detroit-style leads with 4 of 7 votes, ahead by 2." (summary at time T)
  3. Cast two more votes (Margherita, then Pepperoni) at separate moments, advancing the clock 5 s after each (T+5, T+10, T+15).
    - expect: The region text is unchanged from T until T+20
  4. `runFor` until T+20 s.
    - expect: The region now reads the latest summary, "Detroit-style leads with 4 of 9 votes, ahead by 1."
    - expect: Across the whole run the observer saw exactly two text changes (empty to first, first to latest), never more than one per 20 s

#### 8.5. Polling stops once the poll settles

**File:** `tests/live-race/polling-stops-when-settled.spec.ts`

**Steps:**
  1. Seed Tacos 3, Ramen 1 with `closesInMs: 6000` owned by the creator. Count requests matching `polls.getCreatorPoll`, `page.clock.install()`, open the creator view and `runFor(5000)`.
    - expect: The request count increases by 1 per 5 s while the poll is open
  2. Wait in real time (at most 10 s) until the server passes the closing time, then `runFor(5000)` until the settled reveal replaces the live race. Record the request count N.
    - expect: The "In the lead" live view and "Live — updates as votes land" are gone; the settled view is shown
  3. `runFor(5000)` six times (30 s).
    - expect: The request count stays N: polling has stopped
  4. Repeat with a second poll closing in 6 s opened as `asVoter(poll.id, poll.voters[0].token)` at `/p/<id>` counting `polls.getVotePage`.
    - expect: Same behaviour: requests continue while open and stop after the settled view appears

#### 8.6. A failed refresh keeps the last numbers and recovers on the next

**File:** `tests/live-race/failed-refresh-recovers.spec.ts`

**Steps:**
  1. Seed Pizza state owned by the creator, `page.clock.install()` and open the creator view ("3 of 6 votes"). Then `page.route` the `polls.getCreatorPoll` tRPC URL to respond 500 until removed.
    - expect: Initial load is correct
  2. `runFor(5000)` repeatedly (up to ~15 s to cover query retries).
    - expect: The leader card, pack rows and score line still show the last valid numbers ("Detroit-style", "50%", "3 of 6 votes", "6 votes in — still anyone’s game")
    - expect: The page does not switch to "This poll is missing." or a blank/error state
  3. Remove the route, cast one vote for Detroit-style from `browser.newContext()` and `runFor(5000)`.
    - expect: The view updates to "4 of 7 votes" and "7 votes in" on the next refresh without reload

### 9. Responsive and motion (creator)

**Seed:** `tests/seed.spec.ts`

#### 9.1. Reduced motion removes reorder and width animation

**File:** `tests/live-race/reduced-motion-no-animation.spec.ts`

**Steps:**
  1. Call `page.emulateMedia({ reducedMotion: 'reduce' })` and an init script that wraps `Element.prototype.animate` to count calls. Seed Tacos 4, Ramen 2, Burgers 1 owned by the creator, `page.clock.install()` and open the creator view.
    - expect: Computed `transition-property` of `[data-bar]` and of each tally tick is `none`
  2. From `browser.newContext()` cast two votes for Burgers (Burgers 3, Ramen 2: the pack rows swap order) and `runFor(5000)` after each.
    - expect: Rows are reordered (Burgers above Ramen) and bar widths change (Burgers 75%, Ramen 50%)
    - expect: The recorded `animate` call count is 0 and `document.getAnimations()` has no running animation
  3. Control: set `reducedMotion: 'no-preference'`, repeat with a fresh poll.
    - expect: At least one `animate` call occurs for a moved row and `[data-bar]` has a 0.3 s width transition

#### 9.2. Creator view has no horizontal scroll at 320px and 1280px and wraps long labels

**File:** `tests/live-race/creator-responsive-long-labels.spec.ts`

**Steps:**
  1. Seed "Detroit-style deep dish with roasted garlic, caramelised onions and extra-sharp provolone" 5 votes (suggestedBy Priya), "Pepperoni with hot honey, pickled jalapeños and a drizzle of ranch on the side" 3, Margherita 1, and a long poll title of 100 characters, owned by the creator. Set the viewport to 320x640 and open the creator view.
    - expect: `document.documentElement.scrollWidth <= window.innerWidth` (no horizontal scroll)
    - expect: The long labels wrap onto several lines; each label's `scrollWidth <= clientWidth`
    - expect: The right edge of every percentage and "N votes" element is within the viewport (left >= 0, right <= 320)
    - expect: The share link text breaks within its box and "Copy link" and "End voting" remain visible
  2. Set the viewport to 1280x800.
    - expect: No horizontal scroll; content is centred in its max width
    - expect: Pack rows lay label, bar (about 200 px) and percent/count on a single line
    - expect: Leader percentage, count pill and the ribbon "In the lead" do not overlap the heading

### 10. Responsive (voter)

**Seed:** `tests/seed.voter.spec.ts`

#### 10.1. Voter race has no horizontal scroll at 320px and 375px and wraps long labels

**File:** `tests/live-race/voter-responsive-long-labels.spec.ts`

**Steps:**
  1. Seed "Detroit-style deep dish with roasted garlic, caramelised onions and extra-sharp provolone" 5 votes, "Pepperoni with hot honey, pickled jalapeños and a drizzle of ranch on the side" 3, Margherita 1. Use `asVoter` with the token of the Margherita voter. Set the viewport to 320x640 and open `poll.votePath`.
    - expect: No horizontal scroll (`scrollWidth <= innerWidth`)
    - expect: Long labels wrap; each row's percentage and "N votes" text sits fully inside the 320px viewport
    - expect: The "Your vote" chip on the Margherita row and the "Copy link · nudge the stragglers" button are fully visible
  2. Set the viewport to 375x667 and reload.
    - expect: No horizontal scroll; the content column is at most 375px wide; the leader percentage, count text (two lines) and tally stay within the card

### 11. Known gaps

**Seed:** `tests/seed.spec.ts`

#### 11.1. [KNOWN GAP] Creator race page uses the designed chrome with a skip link and way back to the dashboard

**File:** `tests/live-race/known-gap-creator-chrome.spec.ts`

**Steps:**
  1. Seed Pizza state owned by the creator and open `creator.creatorPath`. Press Tab once.
    - expect: Per the design (as on /dashboard): a `banner` with a "Tiebreak home" link and a navigation with "Dashboard"/"My polls", and a first-focus "Skip to content" link targeting `#main-content`
    - expect: A clear way back to the dashboard in that designed chrome
    - expect: Today (known gap): the page is topped by a leftover scaffold header, an unlabelled navigation with plain links "Home" (/) and "Dashboard" (/dashboard) plus the user button; there is no "Skip to content" link, no "Tiebreak home" banner and no "New poll" action, so the test will fail on the designed-chrome expectations

#### 11.2. [KNOWN GAP] Creator page browser title names the poll

**File:** `tests/live-race/known-gap-creator-title.spec.ts`

**Steps:**
  1. Seed Pizza state owned by the creator and open the creator view.
    - expect: Expected: the document title includes the poll title, for example "Pizza night: what are we ordering? · Tiebreak" (the voter view uses "You voted · <title> · Tiebreak")
    - expect: Today (known gap): the title is the generic "Your poll · Tiebreak" (observed live), so the test fails until fixed

#### 11.3. [KNOWN GAP] A failed background refresh does not raise a raw error toast

**File:** `tests/live-race/known-gap-refresh-error-toast.spec.ts`

**Steps:**
  1. Seed Pizza state owned by the creator, `page.clock.install()`, open the creator view and route `polls.getCreatorPoll` to respond 500. `runFor(5000)` repeatedly until retries are exhausted (~15 s).
    - expect: Expected: the last valid race stays on screen without any raw error toast (a failed background refresh is silent or phrased for the user)
    - expect: The race itself stays correct ("3 of 6 votes")
    - expect: Today (known gap, derived from `apps/web/src/utils/trpc.ts`): the query cache shows a sonner toast in `region "Notifications"` with the raw tRPC error message and a "retry" action on top of the still-valid race, so the no-toast expectation fails
