# F6 Vote and Confirm Design

## Scope

Implement only the public voter flow through confirmation and cast. The flow ends after a successful cast; the post-vote Social Race is F8 and is out of scope.

## User Flow

`/p/[pollId]` loads an open poll without creator authentication. The page follows the supplied screens 07 and 08: open-status pill, poll title, identity card, empty ballot, final-vote note, and sticky cast CTA. Suggestion UI is deferred to F7. The CTA stays disabled until the voter has a non-empty trimmed name and an option selection, and its enabled label restates the selected option.

The identity card uses six Micah avatar seeds and four tint choices. The selected tint recolors every avatar preview. The ballot is a native single-choice radio fieldset with an unmistakable teal selected row. A bottom-sheet confirmation dialog is opened by the enabled CTA. It moves focus to `Yes, cast it`, traps Tab, closes on Escape, backdrop click, or `Go back`, and restores focus to the CTA.

After `Yes, cast it`, the UI shows a cast-success state rather than the F8 race. A returning browser is shown an already-voted state and cannot access a second ballot.

## Server Contract

Add public `polls.getVotePage` and `polls.castVote` procedures. The read procedure returns open poll metadata, approved options, closing information, and an `alreadyVoted` result for the supplied poll-scoped token. It evaluates an expired open poll as settled on read. It never returns voter names or avatars from existing votes.

The cast procedure accepts the poll ID, option ID, trimmed voter name, DiceBear seed/tint, and poll-scoped voter token. It validates the option belongs to the poll, the option is approved/creator-owned, the poll is open and not past its deadline, and the token has not already voted on that poll. It acquires a poll-scoped transaction advisory lock before the existing-vote check and insert, enforcing one submission per token; the database uniqueness constraint is only a row-level backstop. A settled poll and a duplicate token return clean conflict errors.

The client creates and persists a random token in localStorage under a poll-specific key. The token is casual prevention, not forensic identity: a different browser can vote, but refreshes and repeated submissions from the same browser cannot.

## Accessibility and Failure Handling

Use visible labels, required fields, `aria-describedby` errors, `aria-invalid`, and focus to the first invalid field. Invalid submission keeps all entered identity and ballot values. Use a real dialog with `role="dialog"`, `aria-modal`, labels, keyboard trapping, and focus restoration. Avatar images use the hosted Micah endpoint with URL-encoded seed/tint and fall back to the tint circle on error. A failed cast keeps the form state and offers a retry message; no raw server error is shown.

## Verification

API tests cover input validation, missing/past/settled polls, invalid options, duplicate token rejection, and successful insertion. Component tests cover the empty initial ballot, CTA gating and label, avatar/tint selection, validation focus, dialog keyboard behavior, successful cast, and already-voted rendering. Verify the complete identity → ballot → confirm → cast and refresh/already-voted flows at phone width.
