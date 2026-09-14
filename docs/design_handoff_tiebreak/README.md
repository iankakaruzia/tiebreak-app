# Handoff: Tiebreak — group decision polls

## Overview

Tiebreak is a link-shared group poll app. A creator makes a poll, pastes one link into a group chat, and anyone with the link votes — no account, no app. The product stance is **Social Race**: after voting, a voter sees exactly the same honest live race the creator sees. Who backed what stays hidden until the poll closes; on close, the whole board opens up with attribution.

This bundle covers the full flow: landing, auth, dashboard (empty and populated), create + share, the vote page, the post-vote race, the creator's live results with suggestion moderation, the reveal (winner and tie), a 404, and a dark-mode reveal variant.

## About the Design Files

The files in this bundle are **design references created in HTML** — prototypes showing intended look and behavior, not production code to copy directly. Each `.dc.html` file is a self-contained page that opens in a browser.

The task is to **recreate these designs in the target codebase's existing environment** (React, Vue, SwiftUI, native, etc.) using its established patterns, component library, and routing. If no environment exists yet, pick the most appropriate framework for the project and implement the designs there. Do not lift the HTML wholesale — read it for exact values (hex codes, type sizes, spacing, radii, copy) and rebuild.

`support.js` is the preview runtime these prototype files need in order to render locally. It is **not** part of the design and must not be ported.

## Fidelity

**High-fidelity.** Colors, typography, spacing, radii, borders, copy, and interaction states are final and intentional. Recreate the UI faithfully using the codebase's existing libraries where they can hit these values; where the codebase's defaults conflict (e.g. a house button radius), the values in this README win — the outlined, pill-heavy "game night" look is the brand, not a default.

Two fonts, loaded from Google Fonts:
- **Gabarito** — headlines, numerals, pills, primary buttons. Weights 500–900.
- **Karla** — body copy, labels, metadata, secondary buttons. Weights 400–800.

---

## Core visual system

Read this before any individual screen. Every screen is built from the same five moves.

### 1. Cream tabletop, cocoa ink

The page background is cream (`#FAF2E3`) — never white. Cards sit on it in a lighter cream (`#FFFBF2`). Ink is cocoa (`#38261A`), never black. Secondary text is `#77614C`.

### 2. Outlined objects

Every card, button, pill, input, and avatar has a visible outline, not a shadow:
- Cards and primary/secondary buttons: `2.5px solid #38261A`
- Inputs and quiet chips: `2px solid #A5937E` / `1.5px solid #E3D3B8`
- Small pills inside colored cards: `2px solid #38261A`

Elevation comes from an inset bottom line on filled buttons (`inset 0 -3px 0` in a darker shade of the fill), and buttons press with `transform: translateY(1.5px)` + shadow removed on `:active`. No drop shadows anywhere.

### 3. One tangerine moment per screen

**This is the strictest rule in the system.** Exactly one object per screen is tangerine (`#E2542C` or the deeper `#B93E1E`). Everything else is cream, cocoa, teal, or butter. Per screen:

| Screen | The tangerine object |
|---|---|
| Landing | "Try as guest" button |
| Sign up / Log in | "Continue with Google" button (`#B93E1E`) |
| Empty dashboard | "New poll" button |
| Populated dashboard | "Closing soonest" flag on the featured poll |
| Create poll | "Create poll" button (`#B93E1E`) |
| Share step | "Copy link" button |
| Vote page | The sticky "Cast my vote…" CTA when enabled (`#B93E1E`) |
| Live results (creator) | The leader card |
| Post-vote race (voter) | The leader card |
| Reveal — winner | The winner card |
| Reveal — tie | "Copy result" (both tied cards are **butter**, not tangerine — no crown) |
| 404 | **None.** No tangerine at all on this screen. |

When a screen's usual tangerine object is absent (a poll with zero votes has no leader card), tangerine falls to the next-most-important action on that screen — do not leave two.

### 4. Teal is the system, butter is the highlight

- **Teal** (`#1F7367`) means "the system did something / this is selected": the selected ballot row, "Add it", pack bars, toggles on, focus rings, status confirmations. Its soft tint `#CBE2D8` carries the "Voting open" pill and the vote-confirmed strip.
- **Butter** (`#F3C64F`) is the highlight: the "IN THE LEAD" / "Winner" / "Tied" ribbon, the "1 suggestion waiting" chip, the offset drop-shadow on H1s, and the *filled* portion of the leader's tick tally.

### 5. Riso headline offset

Every page's `<h1>` carries a butter offset behind the type:
```css
text-shadow: 0.04em 0.04em 0 #F3C64F;   /* 0.035em on the 4rem+ landing hero, 0.045em at 375px */
```
The 404 headline is the one exception — plain cocoa, no offset.

### Paper grain

A fixed full-viewport overlay, `pointer-events: none`, `z-index: 50`, an inline SVG `feTurbulence` fractal noise tile at `baseFrequency 0.85`:
- Light mode: `opacity: 0.04`, `mix-blend-mode: multiply`
- Dark mode: `opacity: 0.05`, `mix-blend-mode: screen`

Hide it under `@media (forced-colors: active)` and in print.

---

## Design Tokens

### Color — light mode (default)

| Token | Hex | Role |
|---|---|---|
| Cream tabletop | `#FAF2E3` | Page background |
| Cream card | `#FFFBF2` | Card and input fills, secondary buttons |
| Cream deep | `#F0E3C9` | Settled cards, action dock, inset panels, empty bar tracks, button hover |
| Cream edge | `#E3D3B8` | Dashed dividers, quiet chip borders |
| Cocoa ink | `#38261A` | Text, all outlines, cocoa-fill buttons |
| Cocoa mid | `#5C4733` | Text on butter/cream-deep surfaces |
| Cocoa light | `#77614C` | Secondary text, metadata |
| Cocoa faint | `#A5937E` | Input borders, disabled dots, dashed empty-state borders |
| Tangerine | `#E2542C` | The one accent object |
| Tangerine deep | `#B93E1E` | Primary submit buttons; `#A33517` on hover |
| Tangerine dark | `#D24A22` | Tangerine hover |
| Butter | `#F3C64F` | Ribbons, highlight chips, headline offset, filled ticks |
| Teal | `#1F7367` | System/selected; `#14544B` pressed and inset line |
| Teal soft | `#CBE2D8` | "Voting open" pill, vote-confirmed strip |
| Ink on color | `#FFF7EA` | Text on tangerine/teal fills |
| Scrim | `rgba(56, 38, 26, 0.55)` | Modal overlay |
| Inset on color | `rgba(56, 38, 26, 0.35)` | Chips and stat pills inside the tangerine card |

### Color — dark mode ("lamplit night", stretch)

Only the reveal screen is specified. Same roles, shifted surfaces — this is a warm lamplit table, **not** a navy SaaS dark theme.

| Token | Hex | Role |
|---|---|---|
| Night table | `#1F1610` | Page background |
| Night card | `#2A1F16` | Card fills |
| Night well | `#16110C` | Bar tracks, chips, inset wells |
| Lamp edge | `#C4A882` | All outlines (replaces cocoa) |
| Cream ink | `#FAF2E3` | Primary text |
| Cream ink dim | `#D4C4B0` | Secondary text |
| Butter night | `#D9A82E` | Headline offset |
| Teal night | `#4DB8A6` | Bars, status text, focus ring |
| Dashed divider | `#3A2A1D` | Row dividers |

Tangerine, butter, and `#FFF7EA` are unchanged — the winner card looks the same in both modes. All text pairs meet AA (4.5:1) against their own surface.

### Typography

| Role | Font / weight | Size | Line height | Tracking |
|---|---|---|---|---|
| Hero H1 (landing) | Gabarito 800 | 4.25rem (68px) | 1.0 | −0.03em |
| Page H1 (1280) | Gabarito 800 | 2.75–3.25rem | 1.04–1.06 | −0.02 to −0.025em |
| Page H1 (375) | Gabarito 800 | 2rem (32px) | 1.08 | −0.02em |
| Leader/winner name (1280) | Gabarito 800 | 1.875rem | 1.15 | — |
| Leader/winner name (375) | Gabarito 800 | 1.5–1.875rem | 1.1–1.14 | — |
| Big percentage | Gabarito 900 | 3.625rem (1280) / 2.75rem (375) | 0.9 | tabular-nums |
| Percent sign | Gabarito 800 | 1.3125rem / 1.125rem | 1 | `vertical-align: top` |
| Card H2 / H3 | Gabarito 800 | 1.25–2rem | 1.1–1.2 | −0.015em |
| Pack row percentage | Gabarito 800 | 1.3125rem (1280) / 1.125rem (375) | — | tabular-nums |
| Primary button | Gabarito 800 | 1–1.0625rem | — | — |
| Uppercase pill | Gabarito 800 | 0.75–0.8125rem | — | 0.06em, uppercase |
| Section kicker | Gabarito 800 | 0.8125rem | — | 0.08em, uppercase |
| Option / row label | Karla 800 | 1–1.0625rem | 1.25 | — |
| Lead paragraph | Karla 400 | 1.0625–1.25rem | 1.5–1.55 | — |
| Body | Karla 400 | 0.9375–1rem | 1.5 | — |
| Metadata / caption | Karla 500–700 | 0.8125–0.9375rem | 1.45–1.5 | — |
| Field label | Karla 800 | 0.9375rem | — | — |
| Secondary button | Karla 700 | 0.9375–1rem | — | — |

`font-variant-numeric: tabular-nums` on **every** vote count, percentage, and time. `text-wrap: pretty` on every headline and multi-line paragraph.

### Spacing, radii, sizes

- Page gutters: 32px (1280), 20px (375)
- Content widths: nav/dashboard/landing `max-width: 72.5rem`; results column `50rem`; create/share/404 `40rem`; auth `30rem`; phone `375px`
- Desktop nav height: `4.75rem`
- Card radius **22px**; modal **26px**; inner panels **16–18px**; pills and buttons **999px**; avatars **999px**
- Card padding: 24–30px (1280), 18–22px (375)
- Vertical rhythm between stacked sections: 14–22px (375), 20–36px (1280)
- Minimum hit target **44px**; primary CTAs 52–56px
- Ballot rows: `min-height: 60px`, 14px gap between mark and label, 10px gap between rows
- Bar tracks: 200×12px (1280 pack rows), full-width×11px (375); radius 999px
- Tally ticks: `flex: 1`, height 14px (1280) / 12px (375), radius 4px (1280) / 3px (375), gap 6px / 4px

### Elevation & motion

- Filled buttons: `box-shadow: inset 0 -3px 0 <darker fill>` (48px+ buttons) or `inset 0 -2px 0` (44px)
- `:active` on every button: `transform: translateY(1.5px)` and shadow cleared
- `:hover` on cream buttons: fill moves to `#F0E3C9`
- No transitions are specified. If the codebase has a house transition, 120–160ms ease-out on background-color is appropriate; never animate the press offset.

### Focus

`outline: 3px solid #1F7367; outline-offset: 2px` on `:focus-visible` for every button, link, and input (`#4DB8A6` in dark mode). Never remove it.

---

## Screens / Views

### 1. Landing (`Landing - 1280.dc.html`) — 1280px

**Purpose:** explain the product in one sentence and get the visitor into guest mode.

**Layout:** 4.75rem nav (cocoa wordmark left; "Log in" text link + cream-outline "Sign up" right). Hero is a 2-column grid, `minmax(0,1.02fr) minmax(0,0.98fr)`, 64px gap, vertically centered, 60px top / 72px bottom padding.

**Left column:**
- H1 "Stop the group chat going in circles" — Gabarito 800, 4.25rem/1.0, −0.03em, butter offset `0.035em`
- Lead paragraph, `max-width: 32rem`, Karla 400 1.25rem/1.55, `#77614C`: "Tiebreak turns "whatever works" into a decision: one link, one vote each, and a live race everybody can see."
- Button row (16px gap): **tangerine "Try as guest"** (`#E2542C`, 17px 32px, 56px min-height, right-arrow icon) + cream-outline "Sign up" (56px)
- Caption Karla 500 0.9375rem `#77614C`: "Guest mode opens a real sample poll. No account, nothing to install."

**Right column (decorative, `aria-hidden`):** a stack of two cards. A blank cream card `#FDF7EA` with `#E3D3B8` outline rotated −6° and offset (−26px, −46px), and on top a 23rem live-race card rotated 1.5°: "Voting open" pill, poll title, a cream-deep inset panel with the leader name / 45% / "5 of 11", and three teal pack bars scaled to the leader (60% / 40% / 20%).

**How it works:** three cream cards in a 3-column grid above a 2px dashed `#E3D3B8` rule, each with a 32px numbered circle, Gabarito 1.375rem H2, and body copy — "Share one link", "Vote with a face", "Get a reveal".

**Guest block:** a cream-deep `#F0E3C9` card, 34px 38px, outlined, with an H2 "Have a look around first", body copy, and a **cocoa-fill** "Try as guest" repeat CTA on the right.

**Footer:** above a 2px dashed rule; product line left, Privacy / Terms / Contact links right.

No testimonials, no logo wall, no pricing.

---

### 2. Sign up & Log in (`Sign Up - Google.dc.html`, `Log In - Google.dc.html`) — 30rem column

**Purpose:** account creation and return, for creators only.

Identical structure; only the copy differs.

- H1 "Sign up" / "Log in", Gabarito 800 2.75rem, butter offset
- Lead: "An account is for making polls. The crew you send the link to never needs one." / "Pick up where you left off — your open polls are still counting."
- A cream card (26px 24px, 22px radius) holding a single full-width **tangerine-deep `#B93E1E`** button, 56px, Gabarito 800 1.0625rem: **"Continue with Google"**, with a 28px cream circle bearing a cocoa "G" as the leading mark. *(Substitute the official Google mark at build time; the placeholder circle is a stand-in, and Google's branding guidelines govern the real button.)*
- Scope note under the button, Karla 400 0.9375rem/1.5 `#77614C`
- Swap line: "Already have an account? **Log in**" / "New here? **Sign up**"
- Below a 2px dashed rule: "Only here to vote? You don't need an account — open the link the group chat sent you." + cream-outline "Try as guest" (48px)

There is **no** email/password field and **no** row of alternative providers. (Note: this contradicts §10.2 of the original brief, which specified email + password; it was changed on the user's explicit instruction.)

---

### 3. Empty dashboard (`Empty Dashboard - 1280.dc.html`) — first run

**Purpose:** a creator with no polls yet.

2-column grid `minmax(0,1.05fr) minmax(0,0.95fr)`, 64px gap, 56px top padding.

**Left:** kicker "MORGAN'S POLLS"; H1 **"Call it for the crew."** Gabarito 800 4rem/1.02, −0.025em, butter offset; lead paragraph `max-width: 30rem`; **tangerine "New poll"** (the only tangerine object, 56px, with a `+` glyph) beside the caption "Takes about a minute"; then an ordered list of three steps above a dashed rule, each a 28px outlined numeral circle + one line of copy.

**Right (decorative):** three stacked blank poll cards — two rotated ghosts in `#FDF7EA` with `#E3D3B8` outlines, one cocoa-outlined card on top rotated −1.5° containing only grey bars, three empty option rows, and a dashed 40px button placeholder. **No fabricated poll titles or vote counts anywhere.**

The wordmark dot is cocoa (not tangerine) on this screen so it doesn't compete with the CTA. The "Closed" tab is present but inert, `#77614C`.

---

### 4. Dashboard with polls (`Dashboard - Morgan's Polls 1280.dc.html`)

**Purpose:** triage — what needs the creator, what's running, what's done.

Header row: H1 "Morgan's polls" + right-aligned count "3 open · 2 settled".

**"NEEDS YOU" featured block** — a cream card, `grid-template-columns: minmax(0,1fr) auto`, 28px gap:
- Pills: teal-soft "OPEN" + **tangerine "CLOSING SOONEST"** (the one tangerine object)
- H2 "Pizza night: what are we ordering?" Gabarito 800 2rem
- Meta row: clock icon + "Closes today at 7:00 PM", "11 votes", and a **butter** chip "1 suggestion waiting"
- Right rail: cocoa-fill "View live results" over cream-outline "Copy link", both 48px

**"STILL OPEN"** — 2-column grid of cream cards: teal-soft OPEN pill, Gabarito 1.25rem title, metadata line. (Friday film club · 7 votes; Birthday brunch · 0 votes.)

**"SETTLED"** — same grid, but cards are cream-deep `#F0E3C9` with a **`#A5937E`** outline, an `#E3D3B8` "SETTLED" pill with an `#A5937E` dot, the result line in Karla 700 cocoa, and the count beneath. The lighter outline is what separates settled from open at a glance.

"New poll" in the nav is **cocoa-outline** here, not tangerine.

---

### 5. Create + share (`Create + Share - 1280.dc.html`)

Two frames in one file, stacked on a cocoa-tinted board.

**Frame 1 — create form (shown valid and ready to submit), 40rem column:**
- H1 "New poll"
- "What are you deciding?" — pill text input, 52px, `2px solid #A5937E`, cream fill, Karla 700 1.0625rem
- Options fieldset: caption "4 of 10 · minimum 2"; each row is a pill input + a 44px circular outlined remove button with a minus glyph; below, a **dashed** outlined "+ Add an option" button
- Closing date and time in a 2-column grid
- "How many picks?" radiogroup: teal-filled "One vote each" (with check icon) selected, cream-outline "Pick up to N"
- Suggestions toggle card: copy on the left, a 68×40 outlined switch on the right — teal when on, with a 28px cream knob
- **Tangerine-deep "Create poll"** (56px) + a "Cancel" text link. Disabled state: `#F0E3C9` fill, `#77614C` text, `cursor: not-allowed`, no inset shadow.

**Frame 2 — share step, 40rem centered column:**
- Teal-soft "POLL CREATED" pill with a check
- H1 = the poll title, Gabarito 800 3rem, butter offset
- "Paste this into the chat."
- A 999px-radius cream bar, outlined, `padding: 14px 16px 14px 28px`: the URL `tiebreak.test/p/pizza-night` left-aligned and **truncated with `text-overflow: ellipsis; white-space: nowrap`**, and a **tangerine "Copy link"** button (52px, clipboard icon) at the right
- A `role="status"` line below that reads "Link copied" after the click
- Cream-outline "Back to dashboard"
- Closing note: "Voting closes today at 7:00 PM. Anyone with the link can vote — no account needed."

---

### 6. Vote page (`Vote Page - 375.dc.html` empty, `Vote Page - Confirm 375.dc.html` filled + dialog) — 375px

**Purpose:** a voter arriving from the chat link.

- Header: wordmark + teal-soft pill "VOTING OPEN · CLOSES TODAY 7:00 PM"
- H1 = poll title, Gabarito 800 2rem, butter offset
- **Identity card** (cream, 20px): "Your name" pill input (48px); "Pick a face" — a 6-column grid of circular avatar buttons, selected = `3px solid #38261A` + `0 0 0 3px #F3C64F` ring; "Pick a colour" — four 44px tint circles (`#f8c9b9` peach, `#cbe2d8` teal, `#f6e0a4` butter, `#e3d2f2` lilac), selected = cocoa ring + `inset 0 0 0 3px #FFFBF2`. Picking a tint recolors the face grid.
- **Ballot** — a `<fieldset>` with legend "Pick one" and real radio inputs (visually hidden, 44px hit area). Row: 60px min-height, 22px radius, cocoa outline. Unselected = cream fill, cocoa 26px circle mark. Selected = **teal `#1F7367`** fill, `inset 0 -2px 0 #14544B`, cream label, `#14544B` mark with a cream check.
- "Suggest something else" — a full-width dashed-underline text button (44px), only when the creator enabled suggestions
- Note: "Votes are final — you'll confirm before it counts."
- **Sticky CTA** at the bottom over a `linear-gradient(to bottom, rgba(250,242,227,0) 0%, #FAF2E3 38%)` fade. Disabled: `#F0E3C9` / `#77614C`. Enabled: **tangerine-deep `#B93E1E`**, cream text, label restates the pick — "Cast my vote for Detroit-style from Emmy's".

**Confirm dialog** (`role="dialog" aria-modal="true"`): bottom sheet over a `rgba(56,38,26,0.55)` scrim, 335px max, 26px radius. H2 "Lock in your vote?", body "One vote each, and it's final — you can't change it once it lands.", a cream-deep inset panel labelled "YOUR PICK" with the option name and "Voting as Priya" + avatar, then **teal "Yes, cast it"** (52px) over cream-outline "Go back" (48px).

Focus management: focus moves to "Yes, cast it" on open, Tab cycles within the dialog, Escape / "Go back" / scrim click close it and return focus to the CTA.

---

### 7. Post-vote race (`Post-Vote Race - 375.dc.html`) — voter, after casting

Identical race data to the creator's view — this is the Social Race promise.

- Teal-soft confirmation strip: 34px teal check circle + "Vote counted, Sam" / "You picked Pepperoni from Slice House"
- H1 = poll title (1.75rem here)
- Live line: teal ring dot + "Live · **11 votes** in" and "Closes today 7:00 PM"
- **Tangerine leader card** (the one tangerine object): butter "IN THE LEAD" pill, leader name, "Suggested by Priya" chip on a `rgba(56,38,26,0.35)` ground with a 22px avatar, big 45%, right-aligned "5 of 11 votes / ahead by 2", and the **11-tick tally** — one tick per vote cast, the leader's 5 in butter `#F3C64F` and the remaining 6 in tangerine-deep `#B93E1E`
- Pack card: rows separated by `2px dashed #F0E3C9`, each with name, percentage, a teal bar **scaled relative to the leader** (3/5, 2/5, 1/5 — not to the total), and the count. The voter's own row carries a teal-soft "YOUR VOTE" chip.
- Honesty line: "Who backed what stays hidden until voting closes. Then the whole board opens up."
- Actions: cocoa-fill "Copy link · nudge the stragglers" and cream-outline "Suggest something else". **No "End voting"** — that's creator-only.

**No attribution of any kind on this screen** beyond the voter's own vote and the suggester credit on an option.

---

### 8. Live results — creator (`Live Results - Creator.dc.html`) — 1280px, single centered 50rem column

The same race plus the creator's controls.

- Pills: teal-soft "VOTING OPEN" + an outlined "Closes today at **7:00 PM**" pill with a clock icon
- H1 = poll title, Gabarito 800 3.25rem, butter offset
- Crew row: four overlapping 34px avatars (`margin-left: -10px`, cocoa rings) + "**11 of your crew** voted · last one 2 min ago"
- **Tangerine leader card**, 24px padding, `overflow: hidden`, with a **45°-rotated butter ribbon** in the top-right corner reading "IN THE LEAD" (a 190px-wide bar, cocoa top/bottom borders, positioned `top: 27px; right: -34px` inside a 128px clipping box). Leader name at 1.875rem with `max-width: 78%` to clear the ribbon; "Suggested by Priya" chip; 45% at Gabarito 900 3.625rem; "**5 of 11 votes** · ahead by 2"; the 11-tick tally at 14px height.
- Pack card: rows are `display: flex` with 24px gaps — name (flex 1), a fixed 200×12px bar track, and a fixed 118px right-aligned count column, so all three columns line up down the card.
- Scoreline: "11 votes in — *still anyone's game*" (`#B93E1E`) with a "Live — updates as votes land" indicator opposite
- **Pending suggestion bubble**: a cream card with a 22px rotated square notch on its top edge at `left: 34px`, a 50px avatar, "Sam suggested: "Just order salads"", the sub-line "Approve it and it joins with 0 votes — your call, house rules", then **teal "Add it"** and cream-outline "Not this time" (both 44px).
- **Action dock**: a cream-deep 999px bar, `padding: 14px 16px 14px 28px` — truncated URL text on the left, then cream-outline "End voting" and cocoa-fill "Copy link"
- Reassurance under the dock: "Ending early isn't final — you can reopen voting later if the crew changes its mind."

---

### 9. Reveal — winner (`Reveal Winner - 375.dc.html`)

Settled state, first visit after close.

- Header pill flips to cocoa-neutral: `#F0E3C9` ground, `#A5937E` dot, "VOTING CLOSED"
- Poll question as a small kicker, then H1 **"It's settled."**
- **Tangerine winner card**: butter "WINNER" pill with a check, the winning option at 1.875rem, "4 of 9 votes · won by 1" on the dark inset ground, then — below a `2px dashed rgba(255,247,234,0.45)` rule — a "BACKED BY" label and the **named voter chips**: 22px avatar + name on `rgba(56,38,26,0.35)`. The current voter reads "You".
- Pack card: every row now lists its own voter chips (cream `#FAF2E3`, `1.5px solid #E3D3B8`). A zero-vote option shows "Nobody took this one" in `#A5937E` with an empty track.
- Footer: "9 of 11 invited voted. Closed Wednesday at 7:00 PM by Morgan."
- Actions: cocoa-fill "Copy result" + cream-outline "Start a poll with this crew"

The "latecomer" line (a note for someone who never voted) is **off** when the viewer backed an option.

---

### 10. Reveal — tie (`Reveal Tie - 375.dc.html`)

- H1 states it plainly: **"Tied at 4 votes each."** with a body line naming both options
- **Both tied options get identical butter `#F3C64F` cards** with a plain cream "TIED" pill — **no crown, no trophy, and neither gets tangerine.** Chips on butter are cream-filled with cocoa outlines.
- Pack card below with the remaining options and their chips, including "Suggested by Jonah" credit where relevant
- **Tangerine "Copy result"** is the one tangerine object, and its payload is the tie string
- **"Reopen voting"** (cream-outline) appears for the creator only — the rest of the screen is byte-identical for creator and voter

---

### 11. Dark reveal (`Reveal Winner - Dark 375.dc.html`) — stretch

The winner reveal on the lamplit-night tokens. Roles are preserved exactly: the winner card stays tangerine with its butter ribbon and dark-scrim chips; bars and status text become teal-night `#4DB8A6`; "Copy result" stays tangerine-deep; outlines become `#C4A882`; the grain flips to `screen` blend. Build it as a theme swap over screen 9, not a separate layout.

---

### 12. 404 (`404 - Missing Poll.dc.html`)

- 40rem column, 72px top padding
- Kicker "404", then H1 "This poll isn't here." — **plain cocoa, no butter offset**
- Body: "It may have been deleted or the link is wrong. Worth checking the chat for a newer one — links get pasted twice."
- Cream-outline "Try as guest" (56px) + a "Back to Tiebreak" text link
- Above a dashed rule: "Settled polls stay up for 30 days after they close, then they're removed."
- **No tangerine on this screen** — the wordmark dot is cocoa too. No illustration, no stack trace, no login wall.

---

## Interactions & Behavior

`Tiebreak Prototype.dc.html` is the working reference — every behavior below is implemented there against one shared poll state.

### Navigation

```
landing ──Try as guest──────────────────────────────► vote
   │                                                    │
   └──Sign up / Log in──► auth ──Continue with Google──► dashboard
                                                         │
                              ┌──New poll──► create ──► share ──► results
                              └──View live results ─────────────► results

vote ──cast──► voted (race) ──switch view──► results
results ──End voting──► reveal ──Reopen voting──► results
```

### Voting

1. The CTA is disabled until a **non-empty name** and **an option** are both present.
2. Pressing a disabled CTA sets an `attempted` flag and reveals inline errors: "Add a name so the crew knows who voted" (and the name field's border thickens to `2.5px solid #38261A`) / "Pick an option before you cast".
3. Pressing an enabled CTA opens the confirm dialog.
4. "Yes, cast it" appends the voter to the chosen option, records `myVote`, closes the dialog, and routes to the race.
5. One vote per person, final — there is no un-vote or change-vote path anywhere in the design.

### Suggestions

1. "Suggest something else" (hidden if the creator disabled suggestions, or a suggestion is already pending, or the poll is closed) opens a compose sheet. Send is disabled until the text is non-empty.
2. Sending sets one pending suggestion `{ by, text }` — it does **not** touch the ballot.
3. On the creator's results screen, the pending bubble appears and the dashboard gains a butter "1 suggestion waiting" chip.
4. **"Add it"** appends the option to the ballot with **0 votes** and reports "Added to the ballot with 0 votes" in a `role="status"` line.
5. **"Not this time"** discards it and reports "Suggestion declined — nothing changed on the ballot".

### Closing and reopening

- "End voting" sets `closed`, routes to the reveal, and unlocks attribution everywhere.
- The reveal computes winner vs tie from the live counts — if two or more options are level at the top, it renders the tie lockup with no crown.
- "Reopen voting" clears `closed` and returns to the live results. The reveal's footer and the dashboard counts follow.

### Copy actions

Each writes to the clipboard and sets a `role="status"` line ("Link copied", "Result copied", "Tie result copied"). Payloads:
- Link: `https://tiebreak.test/p/pizza-night`
- Winner: `<title> → <option> wins with <n> of <total> votes. tiebreak.test/p/pizza-night`
- Tie: `<title> → Tied at <n> votes each: <A> and <B>, out of <total> votes. …`
- No votes: `<title> → closed with no votes. …`

### Empty and zero states

- **No polls:** the first-run dashboard (screen 3) — blank card outlines, never fabricated rows.
- **Zero votes on an open poll:** no leader card, no tick row, no crown. A cocoa-dashed "No votes yet" card with "Nothing to show until the first vote lands. Send the link and the race starts on its own.", all options listed at 0, and the meta line "0 votes · nothing in yet". Tangerine falls to "Copy link".
- **Zero votes on a closed poll:** "No result." / "Nobody voted" with "There's nothing to settle. Reopen voting and give the crew another nudge."
- **Suggestions disabled:** the suggest affordance is absent, not disabled.

### Accessibility

- Radiogroups use real radios or `role="radio"` + `aria-checked`; ballots are wrapped in `<fieldset>` + `<legend>`.
- Dialogs: `role="dialog" aria-modal="true"` + `aria-labelledby`, focus moved in on open, Tab trapped, Escape closes, focus restored to the trigger.
- Every result change (vote counted, moderation, copy) is announced via `aria-live="polite"` or `role="status"`.
- All decorative art — the card stacks, the tick tally, bar tracks, avatars — is `aria-hidden="true"`, with the numbers available as text.
- Tally ticks and bars never carry meaning alone; the count and percentage are always adjacent in text.

## State Management

```
route            : landing | login | signup | dashboard | create | share
                 | results | vote | voted | reveal | 404
signedIn         : boolean
poll: {
  title          : string
  options        : [{ id, name, voters: string[], suggestedBy? }]
  pending        : { by, text } | null
  suggestionsOn  : boolean
  closed         : boolean
  closesAt       : datetime
}
voter: { name, face, tint, choice, myVote }
ui: { attempted, confirmOpen, suggestOpen, suggestDraft, copyStatus, moderationStatus }
```

Everything displayed is **derived**, never stored: total = sum of voter counts; sorted = options by count descending; leader = first; tie = all options level with the leader; percentage = `round(n / total * 100)`; bar width = `n / leader.count`; tick count = total, with `leader.count` filled.

**Real backend:** the poll and its votes are server state; the creator's results and the voter's race should both subscribe (polling or websocket) so "live" is true. A vote is a single idempotent write keyed to the voter so one person cannot vote twice. Attribution must be **withheld server-side** while the poll is open — do not ship names to the client and hide them in the UI; that's the whole product promise.

## Assets

- **Fonts:** Gabarito and Karla, Google Fonts. Self-host in production.
- **Avatars:** DiceBear "micah" (`api.dicebear.com/9.x/micah/svg?seed=<name>&backgroundColor=<tint>`), rendered as CSS `background-image` on a circular span. Placeholder only — replace with the product's real avatar system.
- **Icons:** inline SVG, 24×24 viewBox, `stroke-width` 2.3–2.8 for outline icons and 4–4.5 for checkmarks, `stroke-linecap: round`. Check, clock, clipboard, speech bubble, arrow, minus, warning triangle. Swap for the codebase's icon set at the same weights.
- **Google mark:** a placeholder cocoa "G" in a cream circle — replace with the official asset and follow Google's branding requirements.
- **Grain:** inline SVG `feTurbulence`, no external file.
- **No photography or illustration** is used anywhere.

## Files

| File | What it shows |
|---|---|
| `Tiebreak Prototype.dc.html` | **The working prototype** — every screen, one shared state, all interactions live |
| `Landing - 1280.dc.html` | Landing page |
| `Sign Up - Google.dc.html` / `Log In - Google.dc.html` | Auth pair |
| `Empty Dashboard - 1280.dc.html` | First-run dashboard |
| `Dashboard - Morgan's Polls 1280.dc.html` | Populated dashboard |
| `Create + Share - 1280.dc.html` | Create form (valid) + share step |
| `Vote Page - 375.dc.html` | Vote page, empty state |
| `Vote Page - Confirm 375.dc.html` | Vote page, filled + confirm dialog |
| `Post-Vote Race - 375.dc.html` | Voter's live race |
| `Live Results - Creator.dc.html` | Creator's live results + moderation |
| `Reveal Winner - 375.dc.html` | Reveal, clear winner |
| `Reveal Tie - 375.dc.html` | Reveal, tie |
| `Reveal Winner - Dark 375.dc.html` | Dark-mode reveal (stretch) |
| `404 - Missing Poll.dc.html` | Missing poll |
| `tiebreak-design-brief.md` | The original product brief these designs were built from |
| `support.js` | Preview runtime for the HTML files — **do not port** |
| `screenshots/` | PNG of each screen, numbered in flow order (see below) |

### Screenshots

`screenshots/` holds one PNG per design, numbered in the order a user meets them. They are for quick reference and review only — **the HTML files are the source of truth** for every value, and the PNGs may lag if a design is edited later.

`01-landing` · `02-sign-up` · `03-log-in` · `04-dashboard-empty` · `05-dashboard-polls` · `06-create-and-share` · `07-vote-empty` · `08-vote-confirm` · `09-post-vote-race` · `10-live-results-creator` · `11-reveal-winner` · `12-reveal-tie` · `13-reveal-winner-dark` · `14-404`

Open any file directly in a browser. Start with `Tiebreak Prototype.dc.html` to understand the flow, then read the individual files for the values.
