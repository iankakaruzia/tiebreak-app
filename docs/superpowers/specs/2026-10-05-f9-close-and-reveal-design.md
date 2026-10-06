# F9 Close and Reveal Design

## Scope

Implement exactly F9: close and reveal. This includes automatic and creator-triggered settlement, settled winner and tie reveals, settled-only attribution, Copy result, creator reopen, accessibility, and the DC2 reveal decisions. It does not include F10 hardening, push updates, dark reveal, or unrelated cleanup.

The visual source of truth is screens 11 and 12 in `docs/design_handoff_tiebreak/README.md` and their named `.dc.html` prototypes. The behavior source of truth is C9, the poll state machine, closing-time requirements, poll-control patterns, celebration guidance, and reveal accessibility guidance.

## Approved design decisions

### Lifecycle and settlement

- Polls remain `open` until their UTC `closesAt` is reached or the creator ends voting.
- Relevant reads use one idempotent settle-if-due path. When `closesAt <= now`, it records `settled` and `settledAt`, making creator, voter, and dashboard views consistent while preserving on-demand deadline evaluation.
- End voting is creator-only, immediate, and idempotent-safe. Late votes and suggestions remain rejected server-side.
- Reopen is creator-only and returns `settled` to `open` with a new future closing datetime. It requires confirmation and a native date/time input defaulted to 24 hours from now. The submitted value is stored as UTC and displayed in the creator’s local timezone.
- Ownership failures use the existing non-leaking not-found behavior.

### Settled reveal

- The tie is the base settled model. A tie is explicit and never silently sorted into a winner.
- Tie heading: `Tied at {count} votes each.` The body names the tied options and explains that nobody won.
- Tied options use identical butter cards and a plain `TIED` pill. They never use a crown, trophy, winner language, or tangerine.
- A clear winner uses `It’s settled.` and one tangerine winner card with a butter `WINNER` pill, vote count, margin, and named backers.
- The full results list shows every option’s count and settled attribution. Zero-vote options say `Nobody took this one`.
- Creator and voter settled views are otherwise identical. Only the creator gets `Reopen voting`.
- A viewer who backed an option is represented as `You`. A viewer who did not vote sees `You didn’t vote this time` without a shaming prompt.
- Attribution is unavailable in every open-poll response and is revealed only after settlement.

### Motion and accessibility

- The authored reveal treatment plays only on the first settle visit. Repeat visits preserve the same information and hierarchy without replaying the reveal.
- `prefers-reduced-motion` receives the same winner/tie information and sense of occasion through static layout, copy, color, and typography.
- Use the existing dialog focus behavior, one polite live region, `role="status"` for copy confirmations, 44px minimum targets, and the 3px teal focus ring.
- Use the handoff’s 375px layout values, 22px cards, explicit borders, and one tangerine object per screen.

### Copy contracts

Copy result and Copy link have distinct payloads:

- Winner: `{pollTitle} → {winnerName} wins with {winnerVotes} of {totalVotes} votes. {voteUrl}`
- Tie: `{pollTitle} → Tied at {tieVotes} votes each: {optionNames}, out of {totalVotes} votes. {voteUrl}`
- Copy link copies only the vote URL.
- Copy statuses are distinct: `Result copied` and `Link copied`.

## Boundaries and data flow

The API creates a settled reveal view model containing poll metadata, winner or tie state, counts, percentages, voter attribution, suggestion attribution, close actor/time, copy-result payload, and viewer state. The open race model remains attribution-safe.

Shared settled reveal components render the creator and voter views. The voter closed path distinguishes a voter who has a recorded vote from a latecomer and renders the settled reveal instead of a generic closed error. The creator action dock owns End voting; the settled creator view owns the confirmation and reopen datetime flow.

## Error handling

- Reject End voting for non-owners and already-settled polls.
- Reject reopen for non-owners, non-future datetimes, and unconfirmed submissions.
- Keep vote and suggestion writes rejected after close, including deadline-derived settlement.
- Make settlement, End voting, and reopen safe to retry without duplicating transitions.

## Verification

- API/domain tests cover deadline settlement, early close, settled-only attribution, winner/tie derivation, copy payloads, reopen validation, and ownership.
- Component tests cover winner reveal, tie reveal, latecomer state, copy statuses, End voting, reopen confirmation, and the 24-hour default.
- Preserve existing F8 live-race tests.
- Browser pass verifies meal-out winner reveal, lake-weekend tie reveal, End voting, and confirmed reopen.
- Before completion, update the README with the DC2 decisions and copy payloads, check F9 in `docs/FEATURES.md`, and move Now to F10 Hardening.
