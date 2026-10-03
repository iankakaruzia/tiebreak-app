# F8 Live Race Design

## Scope

Build the live race (C8) for the creator at `/polls/[pollId]` (screen 10, `Live Results - Creator.dc.html`) and for a voter who has already voted at `/p/[pollId]` (screen 09, `Post-Vote Race - 375.dc.html`), and answer design challenge 1. Counts refresh by polling. End voting, reopen, settling, attribution and the reveal belong to F9. The latecomer stance is decided here and built in F9.

## Decisions

| Question | Decision |
|---|---|
| Stance | Social Race (locked). After voting, the voter sees the same honest race as the creator. Who backed what stays on the server until the poll settles. |
| Where the race is computed | On the server. A pure `buildRace` in `packages/api/src/race.ts` runs inside `getVotePage` and `getCreatorPoll`. Raw vote rows never reach a client. A separate `getRace` procedure was rejected: it needs its own authorization and duplicates the has-voted gate. Client-side tallying was rejected: it ships voter identities while voting is open. |
| Who sees counts | The poll's owner always sees them. A voter sees them only once their token has a vote row. Before voting, `getVotePage` returns no counts, so the race cannot steer an undecided voter. |
| Tied lead | One tangerine card with a "Tied for the lead" pill. Every tied name is listed in display order, with "Tied at 4 votes each · 36% each" and no "ahead by". The tally lights every voter who backed any of the tied options. |
| More than 20 voters | At 21 voters or more, the per-voter ticks become a share-of-total meter. Butter fill is leader votes ÷ total voters, and the rest is tangerine-deep. Pack bars stay relative to the leader, and counts sit beside every percent. Votes are final, so the voter count only rises and the switch never flips back. |
| Zero votes | No leader is invented. The card reads "No votes yet" and asks the creator to share the link. |
| Live updates | Each page polls its own query every 5 seconds while the poll is open and the tab is visible. |
| End voting | Not shown. F9 owns it, and a dead button would mislead. |

## Voter Timeline (DC1)

These three states share `/p/[pollId]`, and each one makes clear whether the voter can still act.

1. **Post-vote.** The confirm dialog closes and the vote page query refetches. Focus moves to a teal strip reading "Vote counted, Sam" / "You picked Pepperoni from Slice House". Below it, the voter sees the race the creator sees, a "Your vote" chip on their row, the honesty line "Who backed what stays hidden until voting closes. Then the whole board opens up.", "Copy link · nudge the stragglers", and "Suggest something else" when suggestions are on. The confirmation uses the voter's name once, because a name is personal and a reaction animation would be cloying.
2. **Return visit while open.** The same page reads "You backed Pepperoni from Slice House" / "Votes are final. The race is still on." There is no ballot and no takeback. The document title becomes "You voted · {poll title}", so a screen reader announces why the ballot is missing. The return visit is recognized by the voter token in this browser.
3. **Latecomer, built in F9.** The page shows a result, not an apology. It has a "Voting closed" header, no ballot and no suggest button. It shows the settled race with attribution, since the poll has settled, and the voter's own choice when they had one. F8 keeps the existing "Voting has closed." state.

Seeing the live race may sway later voters. That is intended: the group chat already talks about the vote, and hiding counts from people who have voted would only send them back to the chat to ask.

## Data Shape

```ts
type RaceOption = {
  id: string;
  label: string;
  votes: number;
  percent: number;          // whole number of votes ÷ voters; 0 with no voters
  relativeToLeader: number; // votes ÷ leader votes, 0..1; 0 when the leader has none
  suggestedBy: { name: string; avatar: Avatar } | null;
  tiedWith: string[];       // labels of other pack rows with the same count
  mine: boolean;
};
type RaceLead =
  | { kind: "none" }
  | { kind: "single"; option: RaceOption; aheadBy: number; backers: number }
  | { kind: "tied"; options: RaceOption[]; votesEach: number; backers: number };
type Race = { totalVoters: number; tally: "ticks" | "meter"; lead: RaceLead; pack: RaceOption[] };
```

- Only options on the ballot count. Pending and declined suggestions are left out.
- `backers` is the number of distinct voters behind the lead, which is what the tally lights.
- Pack rows at zero votes are not called tied.
- Standings sort by votes, highest first, and equal counts fall back to `displayOrder`.
- `totalVoters` counts distinct voter tokens, so multi-choice percentages stay per voter.
- Counts are derived from vote rows on every read, following the derive-counts-from-votes rule in `data/README.md`.
- `getVotePage` adds `race` and `me: { name, choiceIds }`. Both are `null` until this token has voted.
- `getCreatorPoll` adds `race` and `crew: { count, recent, lastCastAt }`. The share link is built in the browser from the page origin. `recent` holds the four newest voter avatars, as on screen 10. Who voted is not attribution; who voted for what is.

## Presentation

- **Leader card.** This is the single tangerine object on each page, with a 22px radius and a 2.5px cocoa border. It has a butter "In the lead" pill on the voter page and a rotated ribbon on the creator page. It shows the big percent, "5 of 11 votes · ahead by 2", and the tally: 14px ticks on the creator page and 12px on the voter page, butter `#F3C64F` for votes and tangerine-deep `#B93E1E` for the rest. The tally is `aria-hidden`. The numbers are in text.
- **Pack.** Teal bars on a cream-deep track sized relative to the leader. The percent always has its count beside it. Rows that tie read "Tied with Heat". The creator layout has fixed 200px bar and 118px count columns. The voter layout stacks.
- **Copy.** "11 votes in, still anyone's game" when the lead is two or fewer or tied, and "pulling ahead" from three. All numbers use tabular numerals.

## Live Behavior and Accessibility

- **One polite live region per page.** It is a visually hidden summary such as "Detroit-style from Emmy's leads with 5 of 11 votes, ahead by 2." The visible scoreline is not live, so it can stay current while announcements are throttled. The region speaks only when that sentence changes, never on first load, and at most once every 20 seconds, carrying the latest sentence. The copy-link `role="status"` and the F7 moderation status stay, as `guidance/accessibility.md` allows.
- **Polling never moves focus or scroll.** When ranks change, rows settle with a short FLIP transition and bars ease over 300ms. Under `prefers-reduced-motion` everything updates instantly.
- **Focus.** The 3px teal focus ring applies to every control. Touch targets are at least 44px.

## Testing

- `race.test.ts` covers pizza night (5/3/2/1, ahead by 2), film club (a one-vote lead and a second-place tie), a tied lead, zero votes, the 20/21 switch, whole-number percents, `mine`, and the absence of voter names.
- Router tests check that `getVotePage` returns no race before voting and no other voter's name after it, and that `getCreatorPoll` returns the race and crew.
- Copy and live-region tests use fake timers. Component tests cover ticks, counts beside percents, ties in words and the "Your vote" chip.
- A browser pass covers both pages for pizza night and film club, including a second browser context casting a vote while the first one watches.
