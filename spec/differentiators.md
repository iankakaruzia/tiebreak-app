# Differentiators

Ways to make your Tiebreak stand out beyond the core requirements. These aren't extra credit for volume: each one is a chance to go deep on a specific skill and give reviewers something to remember. Pick the one or two that match where you want to grow; a single differentiator done properly beats all four done shallowly.

(Accessibility is deliberately not on this list: WCAG AA is a core requirement of every feature, not a way to stand out.)

## 1. Truly Live Results

**Skill area:** Real-time backend architecture + purposeful motion

**What to build:** Replace polling with real-time push (WebSockets, server-sent events, or a managed layer like Supabase Realtime) so a vote cast on one phone lands on the creator's screen inside a second. Then make the arrival *felt*: the new tally tick stamps in, the pack bars re-sort smoothly, the "11 votes in" line updates without a jump. Handle the unglamorous parts: reconnection after a dropped connection, catching up on missed votes, and not double-animating on catch-up.

**Why this is impressive:** Real-time sync is a staple interview topic that most portfolio projects fake with a refresh button. Doing it properly, including the failure modes, proves you can reason about state distributed across clients. Pairing it with restrained, meaningful motion shows the frontend judgement to match.

## 2. The Share Card

**Skill area:** Image generation + design under constraints

**What to build:** A generated result image, built for the group chat. When a poll settles, produce a chat-sized card (winner, score, the crew's avatars) via canvas, SVG-to-PNG, or a server route (Open Graph image generation is the natural home: the poll link then unfurls into the result right inside WhatsApp or Discord). Design it as its own artifact: legible at thumbnail size, on-brand, and honest about the numbers like every other Tiebreak surface.

**Why this is impressive:** Designing for a 1200×630 image with no hover states, no responsive breakpoints, and one glance of attention is a genuinely different discipline from building screens, and OG-image pipelines are a real production skill teams pay for. It also completes the product loop: the decision travels back to the chat where it started.

## 3. Sudden Death

**Skill area:** Product thinking + interaction design

**What to build:** The product is called Tiebreak, so actually break ties. When a poll settles level, offer the creator a designed resolution instead of a shrug: a quick sudden-death revote between only the tied options (shorter window, same crew), or a dramatic coin-flip moment for groups that just want the call made. Build the full flow: detecting the tie, proposing the tiebreaker, notifying the crew through the same link, and a reveal that acknowledges the two-round story.

**Why this is impressive:** This is inventing a feature, not implementing one: there's no reference design, no tutorial, and a dozen small decisions (who triggers it? what if it ties *again*?) that reveal how you think about products. It also exercises the state machine harder than anything in core: a poll that spawns a linked follow-up poll is a real modeling problem.

## 4. Quick Starts

**Skill area:** UX design + data-informed defaults

**What to build:** Kill the blank form. A set of poll templates for the decisions groups actually repeat (Film night, Takeaway, Whose turn?, Where to meet), each pre-filling options, a sensible closing window, and suggestion settings, editable before sharing. Go further: let creators re-run a settled poll ("Same again next Friday?") with one tap, carrying the options forward and resetting the votes.

**Why this is impressive:** Templates look simple and aren't: they force you to research what people actually poll about, design the template-picking moment so it speeds creators up rather than adding a step, and decide how far a "default" should go. Re-running polls adds a data-modeling wrinkle (what's copied, what's linked, what's reset) that shows product sense and schema sense together.
