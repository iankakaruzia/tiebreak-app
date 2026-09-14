# Tiebreak — Claude Design Brief

A self-contained design brief for generating Tiebreak’s UI in Claude Design. Attach this file and `preview.jpg` (the live-results concept). Do not invent screens, features, or a visual system beyond what this brief specifies.

**Viewports:** vote page at **375px first**, then 320px and 768px. Creator screens at **1280px**, surviving **320px** with no horizontal scroll. Working screens are a single centered column.

**Sample content default:** Pizza night (open, 11 votes) unless a prompt names another poll.

---

## 1. How to use this file

1. Attach this brief and `preview.jpg`.
2. Generate one screen (or one state) per prompt. Use the prompt starters at the end.
3. Hold the color-role hierarchy. If two things on a screen are tangerine, one of them is wrong.
4. Use the names, options, and counts in §12. Do not invent “Option A / Option B” or fake testimonials.
5. Light mode is the default personality. Generate dark mode only when asked (stretch 14).
6. Do not generate sudden-death rounds, Open Graph share cards, WebSocket-only motion, or poll templates unless a prompt explicitly asks. Those are out of scope.

---

## 2. Product

Tiebreak settles group decisions. A creator makes a poll (pizza, film night, whose turn to drive) and pastes a link into the group chat. Voters tap through on their phones, type a name, pick a face, and vote. No accounts. Voters can suggest options; the creator approves or declines. Results update live and stay honest at small numbers. Closing ends in a reveal worth screenshotting back into the chat.

**Success case:** a poll goes from created to decided inside a single group-chat conversation.

### Audiences

| Audience | Who | Device | Auth | What they need |
|---|---|---|---|---|
| **Organizer** | The friend who makes the plan. Sample creator: Morgan. | Desk and phone | Account | Create, share, watch the race, moderate suggestions, call time |
| **Voter** | A friend mid-conversation. Will never make an account. | Phone | None | Name, face, vote, done — self-explanatory in about five seconds |
| **Latecomer** | Taps the link after voting closed. The common edge case, not a failure. | Phone | None | A settled result that tells the story, never an error page |

Groups are small and short-lived: typically 3–15 voters, decided in hours.

**Tone:** warm game-night energy. Playful, not childish. Decisive, not bossy. Game-like, not gamified (no points, streaks, or confetti on every click). It is a game night, not a form.

---

## 3. Locked stance: Social Race

These seven rules are product law. Do not offer sealed-ballot or “results after close only” alternatives.

1. **After voting, voters see the live race** — the same honest data viz as the creator (segmented tally, relative bars, counts beside percentages). Who voted for what stays hidden until the poll settles.
2. **“You backed [option]” is visible** in every post-vote and settled state for someone who voted.
3. **One vote URL, three distinct states:**
   - Open + not voted → ballot
   - Open + voted → “You’re in” + live race + your pick
   - Settled → reveal (winner or tie) + attribution
4. **Latecomers land on the reveal as a result they belong to** (“The crew picked X”), not an apology and not “you missed it.” No ballot.
5. **The reveal’s job is celebration plus attribution.** Numbers were already visible during the race. Butter and tangerine get loud here. Copy result pastes a text summary for the chat.
6. **First run exists to get a link into the chat.** A poll with zero votes never says “leading.”
7. **Ties are a designed outcome, stated in words.** Never let sort order silently crown a winner.

### Hard rules that must not break

- Voters never hit a login wall.
- Votes are final. Casting earns a confirmation step. No takebacks in the UI.
- Suggestions are always “Suggested by Priya”, never “write-in” or “user-submitted.”
- An approved suggestion joins the ballot with **0 votes**. Approval is admission, not endorsement. Say so.
- Declining a suggestion has an undo (toast).
- During an open poll, results show **counts only**, never who backed what.
- Percentages never appear without their counts. No decimal percentages.
- The leader gets a segmented per-voter tally, not a full-width bar.
- Pack bars are relative to the leader, not to 100%.
- One tangerine moment per screen.
- No red. Errors are cocoa ink, a warning icon, and plain words.
- Light is the default. Dark mode is a specified stretch, not a recolor.

---

## 4. Visual system

Cream tabletop, cocoa ink outlines, three game-piece colors with strict jobs. Depth comes from chunky borders and flat color, not drop shadows. Almost everything interactive is a pill. It should read as a physical game on a table, not a SaaS dashboard.

### Color roles

1. **Cream is the canvas.** Warm paper. Nothing is pure white.
2. **Cocoa is the ink.** All text, card borders, icons.
3. **Tangerine is the accent, used once.** The leading option, the winner, or the single primary action.
4. **Teal is the system.** Live/open status, vote bars, affirmative actions (approve, submit vote).
5. **Butter is the celebration.** “In the lead” ribbon, filled tally ticks, pending suggestions, the winner moment. Never a neutral highlight.

### Light tokens

| Token | Hex | Role |
|---|---|---|
| `--color-cream` | `#FAF2E3` | App background |
| `--color-cream-deep` | `#F0E3C9` | Sunken panels, action dock, hover fills, bar tracks |
| `--color-card` | `#FFFBF2` | Cards, list panels, chips on cream |
| `--color-cream-bright` | `#FFF7EA` | Text and icons on tangerine |
| `--color-cocoa` | `#38261A` | Headings, body, borders, icons |
| `--color-cocoa-soft` | `#77614C` | Secondary text, metadata |
| `--color-cocoa-faint` | `#A5937E` | Disabled and decorative strokes only — fails AA for text |
| `--color-tangerine` | `#E2542C` | Leader card, icon-only accents |
| `--color-tangerine-deep` | `#B93E1E` | Primary CTA fill, unfilled tally ticks |
| `--color-teal` | `#1F7367` | Vote bars, approve/submit, live pulse |
| `--color-teal-deep` | `#14544B` | Pressed teal, text on teal-soft |
| `--color-teal-soft` | `#CBE2D8` | “Voting open” pill, default avatar tint |
| `--color-butter` | `#F3C64F` | Ribbon, filled ticks, suggestion bubble, winner accents |
| `--color-butter-deep` | `#D9A82E` | Pressed/hover on butter, butter borders |
| `--color-scrim-on-tangerine` | `rgba(56, 38, 26, 0.35)` | Scrim so small cream-bright text on tangerine meets AA |

Avatar tints (DiceBear `backgroundColor`, no `#`): `f8c9b9` peach · `cbe2d8` teal-soft · `f6e0a4` butter-soft · `e3d2f2` lilac.

### Dark tokens (stretch 14 only)

Lamplit evening, not blue-black SaaS. Same role hierarchy.

| Token | Hex | Role |
|---|---|---|
| `--color-night` | `#1F1610` | App background |
| `--color-night-deep` | `#16110C` | Sunken panels, bar tracks |
| `--color-night-card` | `#2A1F16` | Cards, chips |
| `--color-ink-on-night` | `#FAF2E3` | Primary text (cream as ink) |
| `--color-ink-soft-on-night` | `#D4C4B0` | Secondary text |
| `--color-border-on-night` | `#C4A882` | Card and avatar outlines (2.5px) |
| `--color-teal-night` | `#4DB8A6` | Vote bars and live dot on night surfaces (3:1 vs night-deep) |
| `--color-teal-night-fill` | `#2A9A8A` | Affirmative button fill |

Tangerine, tangerine-deep, butter, and butter-deep stay the same. Primary CTA fill remains tangerine-deep. Do not invert the palette; recast it as a dim dining-room table.

### Contrast pairs (checked — hold to them)

- Cocoa on cream / card / butter / teal-soft — all sizes
- Cocoa-soft on cream / card — body and metadata
- Cream-bright on tangerine — **large text only** (24px+, or 19px+ bold). Small supporting text on the leader card sits on the cocoa scrim
- Cream-bright on tangerine-deep — button labels at any size
- Cream on teal / teal-deep — button labels at 14px bold and up
- Cocoa-faint — decorative only
- Non-text UI (bars, ticks, live dot) needs 3:1 against its track
- Dark: cream on night / night-card; cream-bright on tangerine-deep; cream on teal-night-fill
- Never encode meaning in color alone: pair status colors with a label or icon

### Errors and destructive actions

No red. Tangerine means *winning*.

- **Validation:** cocoa text + warning icon under the field. Thicken the invalid border to 2.5px. Copy does the work: “Add a name so the crew knows who voted”, never “Invalid input.”
- **Failed actions:** cocoa on cream-deep notice + retry: “That didn’t send. Try again.” Keep name, avatar, and selection intact.
- **Destructive / declining:** cocoa-outlined secondary buttons, never a filled accent. Confirmation copy carries the weight.

### Typography

| Usage | Font | Fallback |
|---|---|---|
| Display (headings, numerals, buttons, wordmark) | Gabarito | system-ui, sans-serif |
| Body / UI | Karla | system-ui, sans-serif |

Load Gabarito 500–900 and Karla 400–800. This UI runs bold: 700 is the workhorse, not an emphasis weight.

| Token | Size | Font / weight | Use |
|---|---|---|---|
| `--text-xs` | 0.8125rem | Karla 700–800 / Gabarito 800 | Status pills, ribbon (uppercase, +0.06em tracking), timestamps |
| `--text-sm` | 0.875rem | Karla 700 / Gabarito 700 | Metadata, secondary buttons, chips, vote counts |
| `--text-base` | 0.9375rem | Karla 400–700 / Gabarito 700 | Body, primary buttons, nav links |
| `--text-md` | 1.0625rem | Karla 800 | Option names, card headlines |
| `--text-lg` | 1.3125rem | Gabarito 800 | Pack percentages, section headings |
| `--text-xl` | 1.875rem | Gabarito 800 | Leader option name, modal titles |
| `--text-2xl` | 3.25rem | Gabarito 800 | Poll title (−0.02em tracking) |
| `--text-num` | 3.625rem | Gabarito 900 | Hero percentage on the leader card |

**Tabular numerals** on every percentage, vote count, and countdown (`font-variant-numeric: tabular-nums`).

**Poll titles are user text.** Plan for one word or fifteen. Wrap; step size down with `clamp()` for long titles. Never style titles per-word or multi-color.

### Spacing, shape, depth

4px base. Cards use `--space-6` padding; gaps between cards `--space-8`; page sections `--space-16`.

Two shapes: the **pill** (buttons, chips, badges, dock, bars, avatars) and the **soft slab** (cards at 22px / `--radius-lg`). Small radii only on tally ticks (`--radius-sm`).

- Cards and avatars: solid **2.5px cocoa** border. Chips: 1.5–2px. Do not thin these out.
- **No soft drop shadows.** The one shadow is a pressed-plastic inset on filled buttons: `inset 0 -2px 0` in a darker tone of the button color, plus ~1.5px translateY on `:active`.
- Rows inside a card divide with a **2px dashed cream-deep** rule.
- Focus: **3px teal ring**, offset 2px, on every interactive control.

### Print finish (use all three, and no others)

- **Paper grain:** full-viewport monochrome noise at ~4% opacity, `mix-blend-mode: multiply`. Hide in forced-colors and print.
- **Riso misregistration:** page-title headings only get a butter offset (`text-shadow: 0.045em 0.045em 0` butter). Never on body or UI text.
- **Pressed plastic:** filled buttons give under the finger.

Surfaces stay flat. No patterns, rays, or watermarks on tangerine cards.

### One tangerine moment per screen

| Screen | The tangerine thing |
|---|---|
| Landing | **Try as guest** |
| Empty dashboard | **New poll** (the only place a filled tangerine New poll is earned) |
| Dashboard with polls | None. Featured poll is position + a “Needs you” label, not a tangerine card. New poll is cocoa-outline |
| Vote page | **Cast my vote** (tangerine-deep fill, once enabled) |
| Live results | The **leader card** |
| Reveal | The **winner card** (or the tie lockup — both tied options share butter, neither gets a solo tangerine landslide) |
| Share step | **Copy link** as the one filled action (tangerine-deep) |
| 404 / error | None. Cocoa outline “Back to Tiebreak” |

### Layout widths

| Token | Value | Use |
|---|---|---|
| `--nav-height` | 4.75rem | Top navigation |
| `--content-max-width` | 50rem | Poll views, vote page — single centered column |
| `--form-max-width` | 40rem | Poll creation |
| `--page-max-width` | 72.5rem | Nav, dashboard, landing |

Wider screens get more breathing room, not extra columns. No sidebar-and-widget dashboards.

### Favicon / mark

Tangerine circle, 2.4px cocoa ring, cream check inside. Wordmark: the mark + “tiebreak” in Gabarito.

---

## 5. Voice and copy

A friend keeping score, not a system generating notifications. Warmth comes from word choice, not punctuation. Exclamation marks are rationed for the reveal.

**Always**

- People are “your crew”, not participants or respondents.
- “Suggested by Priya” with her avatar.
- Buttons say what happens: **Add it** / **Not this time** / **End voting** / **Copy link** / **Copy result** / **Reopen voting**.
- Talk to the creator like it’s their table: “Approve it and it joins with 0 votes. Your call, house rules.”
- Keep the race alive: “11 votes in, still anyone’s game”, “ahead by 2”, “Live: updates as votes land.”

**Never**

- “Write-in”, “user-submitted”, “Invalid input”, “Submit”, “Respondents.”
- Fabricated testimonials, press logos, or social-proof bars on the landing page.
- Real domains in mockups. Share links display as `tiebreak.test/p/pizza-night`. Long links truncate with an ellipsis; Copy is the real affordance.

### Copy payloads

**Copy link** copies the vote URL only:

```
https://tiebreak.test/p/pizza-night
```

**Copy result** copies a text summary of the outcome, never the URL. If both buttons copy the same thing, one label is lying.

Winner (use meal-out, a real settled poll):

```
Meal out: which date works?
Thursday 24 September won
4 of 9 votes · 44%
Priya, Jonah, Noor + 1 more backed it
Settled on Tiebreak
```

Winner, all backers named (five or fewer — lake weekend):

```
Lake weekend: which Airbnb?
The A-frame cabin won
3 of 5 votes · 60%
Priya, Ada, Sam backed it
Settled on Tiebreak
```

Tie (designed outcome — invent this state from pizza-night if asked to show a tie):

```
Pizza night: what are we ordering?
Tied — Detroit-style from Emmy's and Pepperoni from Slice House
4 votes each
The crew couldn't pick one
Settled on Tiebreak
```

Announce copy success with `role="status"`: “Link copied” / “Result copied”. Do not move focus.

### Validation and system copy

| Situation | Copy |
|---|---|
| Missing name | Add a name so the crew knows who voted |
| Missing selection | Pick an option before you cast |
| Cast confirm | Votes are final — cast your vote for Detroit-style from Emmy's? |
| Cast CTA (enabled) | Cast my vote for Detroit-style from Emmy's |
| Failed cast | That didn’t send. Try again |
| Approve | Just salads added to the ballot with 0 votes |
| Decline | Not this time — Sam’s idea is dismissed |
| Decline undo | Undo |
| End voting confirm | End voting now? You can reopen later if the crew changes its mind. |
| Reopen confirm | Reopen voting? This undoes the result the crew already saw. |
| Delete confirm | Delete “Pizza night: what are we ordering?”? This removes the poll and every vote. This can’t be undone. |
| Zero votes | Waiting on the crew · 0 votes |
| 0–1 vote race | Too early to call a leader — 1 vote in |
| Tie in the race | Tied at 4 votes each |
| Already voted | You’re in — you backed Detroit-style from Emmy's |
| Latecomer | Voting’s closed — here’s what landed |
| Retention | Removed on 12 Oct |
| Retention 7 days | This poll is removed in 7 days |
| Retention 1 day | This poll is removed tomorrow |
| 404 | This poll isn’t here. It may have been deleted or the link is wrong. |

---

## 6. Component inventory

Build only these. Do not add a component library look (Inter, hairline cards, purple accents).

**Wordmark** — mark + “tiebreak” in cocoa Gabarito. Favicon is the mark alone.

**Creator nav** — full width, `--page-max-width` inner. Left: wordmark. Center or next: text pills “My polls” and “Closed”. Right: cocoa-outline “+ New poll” (filled tangerine **only** on the empty dashboard) and the creator avatar (40px, cocoa ring). Height 4.75rem.

**Status pills** — pill, `--text-xs`, uppercase, tracking. “Voting open” = teal-soft fill + teal live dot + cocoa text. “Settled” = cream-deep fill, no live dot, cocoa text. Closing time = clock icon + “Closes today at 7:00 PM” (viewer’s local time).

**Buttons**

- Primary: tangerine-deep fill, cream-bright label, pressed-plastic inset. Used for the one accent action on that screen (**Cast my vote** on the ballot, **Copy link** on the share step, **Create poll**, **Try as guest**, empty-dash **New poll**).
- System / affirmative: teal fill, cream label — **Add it**, **Send suggestion**. Never use teal for Cast my vote; that button is tangerine-deep.
- Secondary: cocoa outline, cream/card fill — **Not this time**, **End voting**, **Reopen voting**, delete.
- Dock **Copy link** (live results): cocoa fill, cream label. The leader card is already the tangerine moment.

**Cards** — `--color-card`, 22px radius, 2.5px cocoa border, `--space-6` padding. No shadow.

**Leader card** — tangerine fill, cream-bright large type, butter “IN THE LEAD” corner ribbon, hero `%` in Gabarito 900, count on a cocoa scrim (“5 of 11 votes · ahead by 2”), segmented tally along the bottom, “Suggested by Priya” chip (24px avatar) when the option is a suggestion. This is the tangerine moment on live results.

**Pack row** — option name (Karla 800), 20px “Suggested by” line when the option is a suggestion (omit the line for creator options), teal bar on cream-deep track, `--text-lg` percentage + `--text-sm` count (“27% · 3 votes”). Dashed cream-deep divider between rows.

**Segmented tally** — one tick per voter. 11 voters = 11 ticks. Filled = butter. Unfilled = tangerine-deep. `--radius-sm`. Mark `aria-hidden`; numbers live in adjacent text. Past ~20 voters, drop ticks and use counts + relative bars only.

**Avatars** — DiceBear **micah**, circular, cocoa ring (2.5px at 34px+, 1.5–2px below). Sizes: 50px pending bubble, 40px nav, 34px crew stack (overlap −10px, first on top-left), 24px leader chip, 20px list attribution. Decorative next to a visible name: `alt=""`. Alone: real `alt`. Failed load → tinted circle, never a silent gap.

**Crew stack** — overlapping 34px avatars + “11 of your crew voted · last one 2 minutes ago.”

**Action dock** — cream-deep sunken pill/bar. Truncated share URL + **End voting** + **Copy link**. Helper line: “Ending early isn’t final — you can reopen voting later if the crew changes its mind.”

**Suggestion bubble** — speech-tail card, 50px author avatar, quoted option label, “Approve it and it joins with 0 votes. Your call, house rules.” **Add it** (teal) + **Not this time** (cocoa outline).

**Ballot option** — ships unselected. Unselected: card, cocoa outline. Selected: teal fill, cocoa ring, cream check — not a subtle border shift. Native radio (single) or checkbox (pick-up-to-N) inside a fieldset. Touch target ≥ 44×44px.

**Identity picker** — visible “Your name” label + text field; **six** preset micah faces; four tint swatches as buttons or radios. Preview must match the face that will be stored. Keyboard-operable.

**Modal** — real dialog: `role="dialog"`, `aria-modal="true"`, labeled by its heading, focus trapped, Escape closes, focus returns to the trigger. 22px card on a cocoa-tinted dim.

**Toast / undo** — cream-deep or card, cocoa text, **Undo** action. Announced. Generous timeout or a dismiss control (must not vanish before it can be used).

**Empty state** — teaches. Headline + one line + the screen’s primary action. No sad illustration, no fake rows.

**404** — same cream canvas, Gabarito title, cocoa body, cocoa-outline **Try as guest** (and a text link “Back to Tiebreak”). No stack traces.

**Skeletons** — cream-deep slabs sized like the leader card and pack rows. No center spinner on dashboard or results.

---

## 7. Data-viz rules

Live results are the product. Honest numbers are a design feature.

1. **Leader = segmented tally, not a bar.** A full-width bar at 5 of 11 votes lies about a landslide.
2. **Pack bars = option votes ÷ leader votes.** 3 vs a 5-vote leader = 60% width. Bars answer “how far behind?”; text answers “how many?”
3. **Percentages never travel alone.** “45% · 5 of 11 votes”. Tabular numerals on both. No “45.45%”. Round to whole percents; they may not sum to 100 — do not “fix” the math.
4. **Ties are a state.** “Tied at 4 votes each.” If two options lead, both get leader treatment (two tallies or a shared “Tied” lockup) — do not pick a winner by array order.
5. **0–1 votes:** no “IN THE LEAD” ribbon. “Waiting on the crew” or “Too early to call a leader.”
6. **Past ~20 voters:** drop per-voter ticks; keep counts, percentages, and relative bars.
7. **Open poll:** counts only. Attribution (names of who backed what) appears only after settle.
8. **Suggested options can lead and can sit mid-pack.** Do not make every suggestion a winner.
9. **Motion:** mark *new votes landing* (tally tick stamps in, bars re-sort with a brief settle). Do not animate numbers like a slot machine. `prefers-reduced-motion`: snap to the new state, same information.

`preview.jpg` is the design concept for the creator’s live pizza-night screen. Match its hierarchy: status → title → crew → leader → pack → scoreline → suggestion bubble → dock.

---

## 8. Accessibility hard rules

WCAG 2.2 AA applies to every screen, including stretch.

- Heading hierarchy: poll title is the page `h1`. No skipped levels.
- Landmarks: `nav`, `main`, `footer`. Skip link to main.
- Ballot is a **fieldset** of radios or checkboxes with a legend, not clickable divs.
- Options list is a real list. Tally is `aria-hidden`.
- Unique page titles: “Pizza night: live results · Tiebreak”.
- Visible 3px teal focus ring, offset 2px. Never remove outlines without replacing them.
- Suggest dialog is a real modal (see components).
- After approve/decline, the pending card disappears — move focus to the next pending card if one remains, otherwise the scoreline, never `<body>`.
- Confirmations (cast, reopen, delete, end voting) are keyboard-complete; cancel returns focus to the trigger.
- `rem` for type and spacing. Vote page must survive 200% zoom and 320px width.
- One polite live region for the race, throttled (“Detroit-style: 5 of 11 votes, in the lead”). One `role="status"` for copy confirmations. Do not put `aria-live` on every number.
- Already-voted and closed states are announced on load so a screen-reader user is not left wondering where the ballot went.
- `prefers-reduced-motion`: reveal still feels like a reveal through color, type, and copy — not a disabled blank.
- Countdowns, if shown, do not announce every tick.
- Live updates never steal focus or scroll position.
- Color is never the only status cue.
- Touch targets ≥ 44×44px (ballot rows, tint swatches, Add it / Not this time).

---

## 9. Anti-patterns

Do not generate any of these.

**Results spin** — full-width leader bar; percentages without counts; decimal percents; who-voted-for-what while open; slot-machine number animation.

**Voter friction** — interstitials, “sign up to vote”, cookie-wall theater, extra fields beyond name and face, a dead-end closed poll, a change-vote control.

**Celebration creep** — confetti on load or on every vote; points, streaks, badges; a full-volume reveal for `prefers-reduced-motion`.

**Live-update jank** — stealing focus; instant re-sort with no motion cue (and no reduced-motion snap); a firehose of live-region announcements.

**Error handling** — silent failed votes; tangerine or butter on errors; broken-image holes; raw stack traces.

**Layout** — sidebar dashboards; Inter / Plus Jakarta / Space Grotesk as the voice; pure white backgrounds; soft drop shadows as the depth system; two tangerine objects on one screen.

---

## 10. Screen inventory — core

Each screen lists audience, tangerine moment, layout (top to bottom), sample content, and states.

### 10.1 Landing page

**Audience:** anyone. **Tangerine:** “Try as guest” (primary). Sign up and log in are cocoa-outline / text links.

**Layout:** nav (wordmark + Log in). Hero: Gabarito title that states the job (“Stop the group chat going in circles”), one sentence of product, **Try as guest**, secondary Sign up. Three short beats — share a link, vote with a face, get a reveal — no fake quotes or logos. Footer.

**States:** default only. Guest path loads the sample dashboard (Morgan’s five polls), not a blank account.

### 10.2 Sign up / log in

**Audience:** creators. **Tangerine:** the submit button (“Create account” / “Log in”).

**Layout:** centered `--form-max-width` card. Email + password only (no OAuth button row). Visible labels. Link to the other mode. No marketing carousel.

**States:** default, validation, auth error in cocoa.

Creator-only pages (dashboard, create, moderate, end/reopen) sit behind auth. Vote and settled-result URLs never require it.

### 10.3 Dashboard

**Audience:** creator (and guest demo). **Tangerine:** filled **New poll** only when the list is empty. Otherwise New poll is cocoa-outline in the nav.

**Layout:** nav. Featured block: the poll closing soonest (“Needs you”). Then open polls, then settled. Each card: title, status pill, close time, vote count, pending-suggestion count if any (“1 suggestion waiting”). Open and settled are visually distinct (teal-soft vs cream-deep status).

**Sample (guest / Morgan):**

- Featured open: Pizza night · 11 votes · closes today 7:00 PM · 1 suggestion waiting
- Open: Friday film club · 7 votes · closes tomorrow
- Open: Birthday brunch · 0 votes · closes Saturday
- Settled: Meal out · Thursday 24 September won
- Settled: Lake weekend · The A-frame cabin won

**States**

- **Empty (first run):** headline “Call it for the crew.” One line: “Make a poll, paste the link in the chat, and let the crew decide.” Filled tangerine **New poll**. A faint ghost outline of one empty poll card sits behind the copy — no fake names or vote counts. No sad empty-table illustration.
- **One open poll, zero votes:** that card is featured. “Waiting on the crew · 0 votes.” Re-offer **Copy link**. No leader language.
- **Populated:** as above. Guest dataset is this populated state.
- **Closing soon featured:** pizza night when it is the nearest deadline.

### 10.4 Poll creation

**Audience:** creator. **Tangerine:** “Create poll” (tangerine-deep), disabled until valid.

**Layout:** `--form-max-width`. Fields: title (freeform); 2–10 options (add/remove; minimum 2); closing date and time; single vote vs pick-up-to-N (N stepper); suggestions on/off. Under a minute. Inline validation (too few options, closing time in the past) in the cocoa error pattern.

**States:** blank, mid-fill, invalid, submitting. Success goes to the share step, not the dashboard.

### 10.5 Share step

**Audience:** creator, immediately after create. **Tangerine:** **Copy link**.

**Layout:** dedicated screen, not a toast. Poll title. Truncated `tiebreak.test/p/pizza-night`. Large **Copy link**. Line: “Paste this into the chat.” Secondary cocoa-outline “Back to dashboard.”

**States:** default; “Link copied” status. This is the moment the product leaves the app.

### 10.6 Live results (creator) — matches `preview.jpg`

**Audience:** creator, poll open. **Tangerine:** leader card.

**Layout (single column):**

1. Status row: “Voting open” pill + “Closes today at 7:00 PM”
2. Title as `h1` with butter riso offset: “Pizza night: what are we ordering?”
3. Crew stack + “11 of your crew voted · last one 2 minutes ago”
4. Leader card: Detroit-style from Emmy’s · Suggested by Priya · IN THE LEAD · 45% · 5 of 11 votes · ahead by 2 · 11-tick tally (5 butter, 6 tangerine-deep)
5. Pack card:
   - Pepperoni from Slice House · 27% · 3 votes · bar at 60%
   - Veggie supreme from Nino’s · Suggested by Jonah · 18% · 2 votes · bar at 40%
   - Margherita from Lupa · 9% · 1 vote · bar at 20%
6. Scoreline: “11 votes in — still anyone’s game” + “Live: updates as votes land”
7. Suggestion bubble: Sam, “Just order salads”, house-rules line, **Add it** / **Not this time**
8. Dock: truncated link · **End voting** · **Copy link**
9. Fine print: ending early isn’t final

**States:** live race (this); 0 votes (no leader card — waiting copy + Copy link); 1 vote (no “in the lead”); tied leaders; no pending suggestions (hide the bubble); suggestions disabled (no bubble); End voting confirmation dialog.

Moderation lives here, not on a separate admin page. After **Add it**, salads joins the pack at 0 votes with “Suggested by Sam” and an explicit 0. After **Not this time**, the bubble goes, a toast offers **Undo**, focus moves to the next pending card if one remains, otherwise the scoreline.

### 10.7 Vote page (open, not voted)

**Audience:** voter, phone-first. **Tangerine:** **Cast my vote** once enabled (tangerine-deep). Disabled state: cream-deep fill, cocoa-soft label — not tangerine, and not cocoa-faint text.

**Layout at 375px:**

1. Compact header: mark + poll status (“Voting open · closes today at 7:00 PM”). No login.
2. Title.
3. Identity: name field, face presets, tint swatches.
4. Ballot fieldset, nothing pre-selected. Pizza-night public options: Detroit-style, Pepperoni, Veggie supreme, Margherita. **Just order salads is not on the ballot** (pending).
5. Persistent / sticky **Cast my vote** so it stays reachable while the ballot scrolls. Label restates the choice once selected: “Cast my vote for Veggie supreme from Nino’s.”
6. Secondary text button: “Suggest something else” (only if suggestions are on).

**States:** empty; name only; selection only; ready; validation (focus to first invalid field); confirm dialog (“Votes are final — cast your vote for …?”); sending; failed send (notice + retry, fields intact).

Birthday brunch is pick-up-to-2: checkboxes, CTA like “Cast my votes for The Marlowe and Franca’s on the corner.”

### 10.8 Suggest dialog

**Audience:** voter, from the vote page (including after voting, if suggestions are enabled). **Tangerine:** none. Submit is teal (“Send suggestion”).

**Layout:** modal. Title “Suggest something else.” Field for the option label. Sends with the voter’s current name + avatar. Escape / close returns focus to the trigger.

**States:** empty, filled, sending, done (dialog closes; voter stays on ballot or race). Pending suggestions never appear on the public ballot.

### 10.9 Post-vote / return visit (open, already voted)

**Audience:** voter who has cast. Same URL as the ballot. **Tangerine:** leader card (they are now watching the race).

**Layout:**

1. Personal lockup: their avatar + “You’re in, Priya” (or the name they typed)
2. Chip: “You backed Detroit-style from Emmy’s”
3. The live race — same leader + pack viz as the creator, **no attribution**
4. Their option marked “Your vote” in the pack or on the leader card
5. No End voting, no moderation, no New poll
6. Cocoa-outline **Copy link** so they can nudge the chat
7. If suggestions are on: secondary “Suggest something else”

**States:** first landing after confirm (a small, personal confirmation — not confetti); return visit (calm, no celebration replay); already-voted announced on load. This is Social Race: seeing the race after you vote is a feature.

### 10.10 Closing and the reveal

**Audience:** creator and voters share the **same story**. Creator additionally gets **Reopen voting** (secondary, confirm) and does not see End voting. **Tangerine:** the winner card.

**How it differs from live:** the “IN THE LEAD” ribbon becomes a winner treatment (butter + tangerine at their loudest). Attribution appears under each option: “Priya, Ada, Kai + 2 more backed it.” Scoreline becomes a settled line, not “anyone’s game.” **Copy result** appears (distinct from Copy link). Suggestion bubble is gone (pending suggestions do not join after close unless already approved).

**First visit after settle:** a brief, earned motion moment (ribbon/lockup settle-in). **Later visits:** the settled screen, static. `prefers-reduced-motion`: same winner, attribution, and occasion via color and type; no motion.

**Screenshot test:** at phone width, title + winner + score + a few crew avatars must read with no surrounding chrome.

**Winner sample (meal-out):**

- Status: Settled
- Title: Meal out: which date works?
- Winner card: Thursday 24 September · 44% · 4 of 9 votes · butter ribbon “THE CALL”
- Attribution: Priya, Jonah, Noor + 1 more backed it
- Pack: Friday 2 October · 33% · 3 votes · Kai, Lena, Bo backed it; Saturday 10 October · 22% · 2 votes · Ada, Theo backed it
- **Copy result** · creator: **Reopen voting**

**Tie sample:** no crown. Shared lockup: “Tied at 4 votes each” in words. Both leading options get equal butter treatment; neither is a solo tangerine landslide. Copy result uses the tie payload. The product is named for this state.

**Latecomer (settled, never voted):** the same reveal. Line: “Voting’s closed — here’s what landed.” No “You backed …”. No guilt. They are coming to the brunch too.

**States:** winner first visit; winner return; tie first visit; tie return; latecomer; creator with reopen confirm; reopened (returns to live results). The reopen confirm includes a “Closes …” datetime picker, defaulting to 24 hours from now.

---

## 11. Stretch features (11–14)

Generate these when asked. They are in scope for this brief. They are not extra chrome on every core screen.

### 11. Saved voter identity

Account holders keep name + avatar + tint across polls. Guests still type a name and pick a face every time.

- Morgan’s nav avatar matches her saved combo (seed `Morgan`, tint `cbe2d8`).
- If an account holder opens a vote page, identity is pre-filled and still editable. Editing updates the saved default.
- This is convenience, not a wall. Never require an account to vote.

### 12. Poll lifecycle and retention

Settled polls retire **30 days after closing**.

- Every settled dashboard card shows cocoa-soft “Removed on [date]” computed from `settledAt` + 30 days (example: meal-out settled 12 Sep 2026 → “Removed on 12 Oct”).
- On the settled poll itself, a cocoa banner at **7 days** (“This poll is removed in 7 days”) and **1 day** (“This poll is removed tomorrow”). No butter or tangerine on these banners.
- **Delete** is available on any poll, any time: cocoa-outline control → confirm dialog (copy in §5). After delete or retire, the vote URL is the 404 screen.
- **Guest sample polls never retire.** Retention chrome appears only on real creator polls, not on Morgan’s demo set.

### 13. Resilience and edge states

- **Failed cast:** cream-deep notice, “That didn’t send. Try again”, retry, identity and selection intact. Do not show a second ballot or a success state.
- **404:** designed page (§6). Deleted, retired, and nonexistent polls share it. Offer Try as guest or home — never a login wall.
- **Avatar failure:** tinted circle in the chosen tint.
- **Latecomer:** every entry point that can hit a settled or missing poll uses 10.10 or 404 — never a generic browser error.
- **Zero-vote open poll, vote page:** ballot as normal. Creator live view uses waiting copy.

### 14. Dark mode

- **Vote page:** follow `prefers-color-scheme` only. No theme toggle for guests.
- **Creator chrome:** a theme control in the nav (light / dark / system).
- Use the dark token table in §4. Same roles: night canvas, cream ink, one tangerine moment, teal-night bars, butter for celebration.
- Every pair still meets AA. Omit the paper-grain overlay in dark mode so contrast pairs do not shift.

---

## 12. Sample dataset

One creator, **Morgan** (avatar seed `Morgan`, tint `cbe2d8`). Derive all counts from votes. Display times in the viewer’s locale; stored times are UTC. Treat “now” as around **17 Sep 2026, 15:00 UTC** so pizza night “closes today” and film club “closes tomorrow.”

Avatars are `{ seed, tint }`. Render as DiceBear micah, e.g. `https://api.dicebear.com/9.x/micah/svg?seed=Priya&backgroundColor=f8c9b9`.

### Pizza night (hero — open)

- Title: Pizza night: what are we ordering?
- URL: `tiebreak.test/p/pizza-night`
- Single choice, suggestions on, closes 17 Sep 2026 18:00 UTC
- Detroit-style from Emmy’s — **5** (Priya, Ada, Kai, Noor, Theo) — suggested by Priya, approved
- Pepperoni from Slice House — **3** (Lena, Marcus, Elif)
- Veggie supreme from Nino’s — **2** (Jonah, Sam) — suggested by Jonah, approved
- Margherita from Lupa — **1** (Bo)
- Just order salads — pending, suggested by Sam — **not on the public ballot**
- 45% / 27% / 18% / 9% of 11. Leader tally: 5 of 11 ticks filled. Ahead by 2.

### Friday film club (open)

- Title: Friday film club: what are we watching?
- Jaws **3**, Heat **2**, Everything Everywhere All at Once **2** (long label — must wrap)
- One-vote lead; **tie for second** — say it in words, do not break the tie visually
- Closes 18 Sep 2026 19:00 UTC

### Meal out (settled, ended early)

- Title: Meal out: which date works?
- Suggestions off (fixed dates)
- Thursday 24 September **4**, Friday 2 October **3**, Saturday 10 October **2**
- `settledAt` before `closesAt` — ended early once a winner emerged

### Lake weekend (settled on time)

- Title: Lake weekend: which Airbnb?
- The A-frame cabin **3**, Lakeside cottage with the dock **1**, The farmhouse up the hill **1** (suggested by Jonah, approved, did not win)

### Birthday brunch (open, zero votes, multi)

- Title: Birthday brunch: where are we booking?
- Pick up to 2: The Marlowe, Franca’s on the corner, That new place by the park
- 0 votes — “leading” means nothing

---

## 13. State matrix (vote URL)

One URL per poll (`tiebreak.test/p/{id}`). The screen is chosen by poll status × this browser’s voter token.

| Poll status | This browser | Screen |
|---|---|---|
| Open | Has not voted | Ballot (10.7) |
| Open | Already voted | Post-vote race (10.9) |
| Settled | Voted | Reveal + “You backed X” (10.10) |
| Settled | Never voted | Reveal + latecomer line (10.10) |
| Missing / deleted / retired | Any | 404 (§11.13) |

Creator management (live dock, moderation, end, reopen) is a **different** authenticated URL or an owner chrome on the same poll — never shown to guests. Do not put Add it / End voting on the public vote URL.

---

## 14. Do not invent

These differentiators are **out of scope** unless a prompt names them:

1. **Truly live push** — WebSockets / SSE as a requirement. Polling is enough; do not design a “reconnecting…” realtime stack unasked.
2. **Generated share card** — canvas/OG result images.
3. **Sudden death** — tiebreaker revotes or coin flips. A tie is a finished, designed outcome.
4. **Quick starts** — templates (“Film night”, “Takeaway”) or “Same again next Friday.”

Do not add accounts for voters, vote changing, public pending suggestions, or a second results language (sealed totals, sparklines, pie charts).

---

## 15. Prompt starters

Use these as-is or with a viewport note.

1. **Landing.** Design the Tiebreak landing page at 1280px. Cream tabletop, cocoa ink, Gabarito hero. Primary action is Try as guest. No testimonials or logos.

2. **Empty dashboard.** First-run creator dashboard at 1280px. Headline “Call it for the crew.” The only tangerine object is New poll. No fake poll rows.

3. **Dashboard with Morgan’s polls.** Guest dashboard at 1280px using the sample dataset. Feature pizza night as closing soonest. Show the pending-suggestion count. New poll is cocoa-outline.

4. **Create + share.** Two frames: the create form (valid, ready to submit) and the share step for pizza night with truncated `tiebreak.test/p/pizza-night` and Copy link as the tangerine action.

5. **Vote page at 375px.** Open pizza-night ballot, nothing selected, name empty, salads not listed. Cast my vote disabled. Include Suggest something else. Phone-first, sticky CTA.

6. **Vote page ready + confirm.** Same viewport, name Priya, Detroit-style selected, CTA “Cast my vote for Detroit-style from Emmy’s”, confirmation dialog open.

7. **Post-vote race at 375px.** Priya just voted Detroit-style. You’re in + You backed… + live race (5/3/2/1), no attribution, no End voting. Social Race.

8. **Live results matching preview.jpg.** Creator pizza-night at 1280px. Leader card, 11-tick tally, relative pack bars, Sam’s pending salad suggestion, action dock. One tangerine moment: the leader card.

9. **Reveal — winner.** Settled meal-out at 375px, first visit after close. Thursday 24 September won. Attribution visible. Copy result. Latecomer line off (this voter backed it).

10. **Reveal — tie.** Settled pizza-night tied 4–4 Detroit vs Pepperoni. No crown. Copy result uses the tie payload. Same story for creator and voter; creator also has Reopen voting.

11. **404.** Designed missing-poll page. Cocoa ink, no tangerine, no stack trace. Path back via Try as guest.

12. **Dark reveal (stretch 14).** Meal-out winner at 375px using the lamplit night tokens. Same roles, AA pairs, no navy SaaS look.
