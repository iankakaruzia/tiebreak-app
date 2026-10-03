# F7 Suggest and Moderate Design

## Scope

Implement voter suggestions (C6) and creator moderation (C7). A voter proposes an option from the vote page, the creator rules on it from an owner-only poll page, and an approved option joins the ballot at 0 votes. The race, leader card, action dock, End voting, live polling and the post-vote suggest trigger belong to F8 or F9 and are out of scope.

## Decisions

| Question | Decision |
|---|---|
| Who may moderate | The poll's owner only (`polls.creatorId` equals the session user). The seed adopts the five fixture polls for `SEED_CREATOR_EMAIL`. The guest dashboard stays read-only. |
| Where the pending bubble lives | A new owner-only route `/polls/[pollId]`. F7 ships a shell; F8 fills it with the race. |
| Pending cap | One pending suggestion per voter per poll. Many per poll. |
| Undo surface | An inline receipt in the bubble's place. It persists until the creator leaves or declines another. No toast, so no time limit applies. |
| Decline mechanics | Decline writes `declined` at once. Undo calls a restore transition. A deferred client commit and a delete-and-reinsert were rejected: the first leaves a suggestion pending when the tab closes, the second discards a state the schema already models. |

## Data Shape

A suggestion is an `options` row with `source = 'suggestion'`. The server owns one transition table:

| From | Action | To | Guard |
|---|---|---|---|
| (none) | submit | `pending` | poll open, suggestions enabled, voter has no pending row on this poll, label not already on the ballot. `displayOrder` is max + 1 |
| `pending` | approve | `approved` | caller owns the poll, poll open |
| `pending` | decline | `declined` | caller owns the poll |
| `declined` | restore | `pending` | caller owns the poll, that voter has not sent a newer pending suggestion |

`approved` is terminal. Repeating a transition that already happened succeeds with no write. Any other transition is `CONFLICT`. "Open" means `status = 'open'` and `closesAt` in the future, as in `castVote`. "Already on the ballot" compares trimmed labels case-insensitively against creator, approved and pending rows; declined rows do not block.

The app's database driver is `drizzle-orm/neon-http`, which has no interactive transactions (`db.transaction` throws). Every write in this slice is therefore one guarded statement: the guard lives in the statement's `WHERE` clause or in a database constraint, so two racing requests cannot both win. The statements live in `packages/db/src/suggestions.ts` and are tested against real Postgres.

One migration adds nullable `options.suggested_by_token` and a partial unique index on `(poll_id, suggested_by_token)` where `suggestion_status = 'pending'`. Fixture rows keep a null token.

## Server Contract

New module `packages/api/src/suggestions.ts`, wired under `polls` in `packages/api/src/routers/index.ts`.

- `polls.suggest` (public). Input: `pollId`, `label` (trimmed, 1 to 80 characters), `voterName` (trimmed, non-empty), `voterAvatar`, `voterToken`. A pre-read picks the precise error, then one guarded `INSERT ... SELECT` writes the row. Returns `{ optionId, label }`. Errors: `NOT_FOUND` for a missing poll, `CONFLICT` for a closed poll, a duplicate label, or an existing pending suggestion from this token, `FORBIDDEN` when suggestions are disabled. A unique-index violation maps to the same `CONFLICT`.
- `polls.getCreatorPoll` (protected). Input: `pollId`. Returns `{ id, title, status, closesAt, options, pending }`. `options` are ballot rows in display order with `id`, `label`, `voteCount` derived from vote rows, and `suggestedBy: { name, avatar } | null`. `pending` are pending rows with `id`, `label` and `suggestedBy`. A poll the caller does not own returns `NOT_FOUND`. No voter attribution is returned.
- `polls.moderateSuggestion` (protected). Input: `pollId`, `optionId`, `action: 'approve' | 'decline' | 'restore'`. Returns `{ optionId, label, suggestionStatus }`. One procedure over the transition table. A pre-read checks ownership and the current status, then one guarded `UPDATE ... WHERE suggestion_status = <from>` moves the row.
- `polls.getVotePage` gains `mySuggestion: { label } | null`, the caller's own pending suggestion. Other voters' pending rows stay invisible.

## Voter UI

In `apps/web/src/app/p/[pollId]/`:

- "Suggest something else" sits under the ballot as a full-width dashed-underline text button with a 44px target. It is absent when suggestions are off. While the voter's own suggestion is pending, a line replaces it: `Your suggestion “X” is waiting on Morgan.`
- `suggest-dialog.tsx` uses the `Dialog` primitive from `packages/ui` with the F6 confirm sheet values: bottom sheet, 335px max width, 26px radius, 2.5px cocoa border, cocoa scrim. Title "Suggest something else". Fields: "Your idea" and "Your name", the latter bound to the identity card's name. Send is teal and disabled until both are non-empty. Cancel is cream-outline. The cast CTA stays the only tangerine object.
- Focus: the dialog is `role="dialog"` with `aria-modal="true"`, labelled by its title. Focus opens on the idea field and is trapped. Escape, scrim and Cancel close it and return focus to the trigger. After a successful send the trigger no longer exists, so focus moves to the waiting line and a `role="status"` region announces `Suggestion sent. Morgan decides if it joins the ballot.`
- A failed send keeps the dialog open with the draft intact and shows an inline `role="alert"` message. A duplicate label says `That one is already on the ballot.`

## Creator UI

In `apps/web/src/app/polls/[pollId]/`:

- `page.tsx` redirects to `/login` without a session and renders `creator-poll.tsx`. A missing or unowned poll renders a not-found message.
- Layout follows screen 10's single 50rem column: teal-soft status pill, H1 with the butter offset, then an "On the ballot" section listing each option with its vote count as text and a "Suggested by X" chip with a 22px avatar.
- `pending-suggestion.tsx` recreates the handoff bubble: `#FFFBF2` card, 2.5px cocoa border, 22px radius, `20px 24px` padding, a 22px rotated notch at `top: -13px; left: 34px`, a 50px avatar, `Sam suggested: “Just order salads”` at Karla 800 1.0625rem, the sub-line `Approve it and it joins with 0 votes — your call, house rules`, teal "Add it" and cream-outline "Not this time", both 44px pills with the 3px teal focus ring.
- One `role="status"` line reports outcomes: `Just order salads added to the ballot with 0 votes`, `Suggestion declined — nothing changed on the ballot`, `Suggestion restored. It is waiting on you again.`
- An approved option appears in the list at `0 votes` with its "Suggested by Sam" chip.
- Focus after the card disappears: approve moves to the next pending bubble, or to the "On the ballot" heading when none remain. Decline moves to the inline receipt, whose next Tab stop is Undo. Undo moves to the restored bubble.
- The receipt reads `Sam’s suggestion declined. Nothing changed on the ballot.` with an Undo button. It is client state only.
- No tangerine on this screen in F7.
- In `apps/web/src/app/dashboard/dashboard-view.tsx`, the featured "View live results" control and the open poll card titles become links to `/polls/[id]`.

## Seed

`SEED_CREATOR_EMAIL`, when set, resolves a user by email and sets `creatorId` on the five fixture polls. An unknown email fails the seed with a message naming the email. Unset keeps `creatorId: null`.

## Verification

API tests cover every row of the transition table, each guard, owner-only rejection, idempotent repeats, pending rows absent from `getVotePage`, and an approved row joining last with zero votes. DB tests cover the new column, the partial index and seed owner adoption. Component tests cover the dialog's open, trap, Escape, focus restore, Send gating and waiting line, and the creator page's bubble copy, both announced outcomes, each focus target and undo. A real browser pass on `pizza-night`, seeded with an owner, covers suggest, pending visible only to the creator, Add it to 0 votes, and decline with Undo.
