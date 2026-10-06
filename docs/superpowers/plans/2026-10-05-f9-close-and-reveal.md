# F9 Close and Reveal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement F9 close and reveal across the API, database writes, creator and voter routes, documentation, and verification while preserving the F8 race.

**Architecture:** Keep `open` and `settled` as the poll states. Add a shared idempotent settle-if-due operation used by reads, explicit owner-only close/reopen mutations, and a settled reveal view model that is separate from the attribution-safe open race model. Render one shared reveal experience from creator and voter routes, with creator-only close/reopen controls.

**Tech Stack:** Next.js 16, React, tRPC, Drizzle/Postgres, Better Auth Google-only sessions, Vitest, Testing Library, packages/ui, shadcn primitives, Biome.

## Global Constraints

- Implement only F9; do not begin F10 or unrelated cleanup.
- Use `docs/FEATURES.md` as the board; update it only after F9 is complete.
- Use only the named F9 spec headings and reveal handoff HTML as visual/behavior references; do not port `support.js`.
- Store closing times as UTC timestamps and evaluate expired polls on read.
- Reveal attribution only after settlement; open races must not expose voter identity.
- Reopen requires confirmation and a new future datetime defaulted to 24 hours from now.
- Copy says `Suggested by X`, never `write-in`.
- Winner uses one tangerine object; ties use identical butter cards and no crown/trophy.
- WCAG 2.2 AA: 44px targets, 3px teal focus, one polite live region, copy `role="status"`, and equivalent reduced-motion information.
- Before touching Next.js, React, tRPC, Drizzle, shadcn, or related APIs, resolve the installed/current documentation with Context7/find-docs.
- Never commit on `main`; create `slice/f9-close-and-reveal` from up-to-date `main` before implementation edits.

---

### Task 1: Create the F9 branch and implementation baseline

**Files:**
- Create branch: `slice/f9-close-and-reveal`
- Read: `docs/superpowers/specs/2026-10-05-f9-close-and-reveal-design.md`
- Read: `docs/FEATURES.md`

**Interfaces:**
- Consumes: approved F9 design and current F8 implementation.
- Produces: an isolated branch with a clean baseline and no production changes.

- [ ] **Step 1: Verify the workspace baseline**

Run:

```bash
git status --short
git branch --show-current
```

Expected: clean working tree; if this directory has no git metadata, stop and establish the repository/worktree before implementation rather than editing untracked project files.

- [ ] **Step 2: Create the branch from current main**

Run:

```bash
git fetch origin
git switch main
git pull --ff-only origin main
git switch -c slice/f9-close-and-reveal
```

Expected: current branch is `slice/f9-close-and-reveal`, based on current `main`.

- [ ] **Step 3: Resolve library documentation before API/UI changes**

Use Context7/find-docs for the installed Next.js, tRPC, Drizzle, shadcn dialog, and native date/time input integration patterns. Record any version-specific constraints in the implementation notes.

- [ ] **Step 4: Commit the approved design and plan**

Run:

```bash
git add docs/superpowers/specs/2026-10-05-f9-close-and-reveal-design.md docs/superpowers/plans/2026-10-05-f9-close-and-reveal.md
git commit -m "docs: plan F9 close and reveal"
```

Expected: one documentation commit on the slice branch.

### Task 2: Add failing lifecycle and reveal domain tests

**Files:**
- Modify: `packages/api/src/polls.test.ts`
- Modify: `packages/api/src/race.test.ts`
- Modify: `packages/db/src/poll-writes.integration.test.ts`
- Modify: `packages/api/src/dashboard-query.test.ts` or the existing dashboard test file that covers expired polls

**Interfaces:**
- Consumes: current poll fixtures, `Race`, database write helpers, and authenticated procedure test context.
- Produces: failing tests defining `settleIfDue`, explicit close, reopen validation, settled attribution, winner/tie results, and copy payloads.

- [ ] **Step 1: Write failing deadline and explicit-close tests**

Cover:

```ts
expect(await getVotePage(expiredPoll)).toMatchObject({ status: "settled" });
expect(await endVotingAsOwner(openPoll)).toMatchObject({ status: "settled" });
await expect(endVotingAsNonOwner(openPoll)).rejects.toMatchObject({ code: "NOT_FOUND" });
```

Also assert a settled timestamp is persisted, repeated settlement does not change the result, and late vote/suggestion writes remain rejected.

- [ ] **Step 2: Write failing reopen tests**

Cover owner authorization, rejection of non-future datetimes, return to `open`, replacement of `closesAt`, clearing of `settledAt` if that is the existing schema transition contract, and the default computed as approximately 24 hours from the current instant.

- [ ] **Step 3: Write failing reveal model tests**

Cover:

- one clear winner with winner voters and per-option voters;
- a tie with all tied options preserved and no winner;
- no voter attribution while the poll is open;
- current viewer represented as `You`;
- a non-voter represented by the neutral latecomer state;
- suggested options represented as `Suggested by X`;
- zero-vote options represented as `Nobody took this one`.

- [ ] **Step 4: Write failing copy payload tests**

Assert exact payload shapes:

```ts
`${title} → ${winner} wins with ${winnerVotes} of ${totalVotes} votes. ${voteUrl}`
`${title} → Tied at ${tieVotes} votes each: ${optionNames}, out of ${totalVotes} votes. ${voteUrl}`
```

Assert Copy link remains only `voteUrl`.

- [ ] **Step 5: Run the focused tests and confirm failure**

Run:

```bash
pnpm --filter @tiebreak-app/api exec vitest run src/polls.test.ts src/race.test.ts
pnpm --filter @tiebreak-app/db exec vitest run src/poll-writes.integration.test.ts
```

Expected: the new tests fail because lifecycle mutations, settled reveal data, and payloads do not yet exist.

- [ ] **Step 6: Commit the failing tests**

```bash
git add packages/api/src/polls.test.ts packages/api/src/race.test.ts packages/db/src/poll-writes.integration.test.ts packages/api/src/dashboard-query.test.ts
git commit -m "test: define F9 lifecycle and reveal behavior"
```

### Task 3: Implement guarded settlement, close, and reopen writes

**Files:**
- Modify: `packages/db/src/poll-writes.ts`
- Modify: `packages/api/src/polls.ts`
- Modify: `packages/api/src/routers/index.ts`
- Modify: `packages/api/src/dashboard.ts`
- Modify: `packages/db/src/schema/polls.ts` only if the existing transition constraints require a migration
- Create migration under `packages/db/src/migrations/` only if schema changes are necessary

**Interfaces:**
- Consumes: lifecycle tests and existing `findOwnedPoll`/protected procedure patterns.
- Produces:
  - an idempotent database settle-if-due helper;
  - owner-only `endVoting` and `reopenVoting` tRPC procedures;
  - read paths that evaluate expired polls consistently;
  - UTC persistence and future-datetime validation.

- [ ] **Step 1: Implement the minimal guarded settlement helper**

Use a database-time or transaction-safe conditional update so only `open` polls with `closesAt <= now` become `settled`, setting `settledAt` once. Return the current poll state for already-settled rows.

- [ ] **Step 2: Make relevant reads call settle-if-due**

Update vote-page, creator-poll, and dashboard reads so expired polls are settled before shaping their response. Keep vote and suggestion write guards based on open status and deadline.

- [ ] **Step 3: Implement explicit owner-only End voting**

Add a protected procedure that uses the existing ownership lookup behavior, transitions an open poll to settled immediately, and returns the settled poll/reveal-ready state. Reject non-owners without leaking poll existence and make repeat requests safe.

- [ ] **Step 4: Implement owner-only reopen**

Validate a future datetime with the project’s zod/tRPC conventions, convert/persist it as UTC, transition settled to open, and make repeated requests deterministic. Return the refreshed open state.

- [ ] **Step 5: Expose the procedures through the app router**

Add the mutations under `polls` using the existing router naming style, without changing auth providers or scaffolding.

- [ ] **Step 6: Run focused API/database tests**

Run:

```bash
pnpm --filter @tiebreak-app/api exec vitest run src/polls.test.ts src/race.test.ts
pnpm --filter @tiebreak-app/db exec vitest run src/poll-writes.integration.test.ts
```

Expected: lifecycle tests pass; reveal shaping tests may remain failing until Task 4.

- [ ] **Step 7: Commit lifecycle behavior**

```bash
git add packages/db/src/poll-writes.ts packages/api/src/polls.ts packages/api/src/routers/index.ts packages/api/src/dashboard.ts packages/db/src/schema packages/db/src/migrations
git commit -m "feat: add F9 poll lifecycle transitions"
```

### Task 4: Implement the settled reveal view model and payloads

**Files:**
- Modify: `packages/api/src/race.ts`
- Modify: `packages/api/src/polls.ts`
- Modify: `packages/api/src/suggestions.ts` only if shared ownership/query helpers are required
- Modify: `packages/api/src/race.test.ts`
- Modify: `packages/api/src/polls.test.ts`
- Modify: `apps/web/src/race/race-copy.ts` if copy helpers belong in the existing race boundary
- Create: a focused settled reveal model module under `packages/api/src/` or `apps/web/src/race/` if keeping API derivation separate from rendering improves boundaries

**Interfaces:**
- Consumes: settled lifecycle state and vote/option rows.
- Produces:
  - `SettledReveal` with `winner | tie`;
  - full option results and voter attribution;
  - viewer state (`backedOptionId`, `isLatecomer`);
  - close actor/time;
  - exact `copyResult` and URL-only `copyLink`.

- [ ] **Step 1: Add the settled result types and failing type assertions**

Define discriminated winner/tie types so a tie cannot be represented as a winner with an arbitrary first option.

- [ ] **Step 2: Query voter names/avatars only for settled shaping**

Keep open race queries attribution-safe. Map votes to each option only after the lifecycle state is settled, preserving display order and suggestion attribution.

- [ ] **Step 3: Derive winner/tie and viewer state**

Calculate highest count, preserve all equal leaders as ties, derive percentages/count labels, map the current voter to `You`, and expose the neutral latecomer state.

- [ ] **Step 4: Add exact copy payload helpers**

Generate winner and tie summaries using the approved contracts. Ensure the URL is not used as the Copy link payload’s prefix/surrounding text.

- [ ] **Step 5: Run API/domain tests**

Run:

```bash
pnpm --filter @tiebreak-app/api exec vitest run src/polls.test.ts src/race.test.ts
```

Expected: all lifecycle and reveal derivation tests pass.

- [ ] **Step 6: Commit the settled model**

```bash
git add packages/api/src/race.ts packages/api/src/polls.ts packages/api/src/suggestions.ts packages/api/src/race.test.ts packages/api/src/polls.test.ts apps/web/src/race/race-copy.ts
git commit -m "feat: add settled reveal model and result copy"
```

### Task 5: Add/confirm UI primitives and build shared reveal components

**Files:**
- Modify or create primitives in `packages/ui/src/components/` using the shadcn CLI only where needed, especially the confirmation dialog.
- Create/modify: `apps/web/src/race/settled-reveal.tsx`
- Create/modify: focused reveal subcomponents under `apps/web/src/race/`
- Create: `apps/web/src/race/settled-reveal.test.tsx`
- Modify: `apps/web/src/index.css` or existing token styles only when required by handoff values

**Interfaces:**
- Consumes: `SettledReveal`.
- Produces: shared winner/tie reveal markup matching screens 11/12, accessible copy buttons/status, reduced-motion-safe first-settle treatment, and creator-only reopen affordance.

- [ ] **Step 1: Add failing component tests**

Test:

- winner card uses tangerine and says `WINNER`;
- tie cards are both butter and say `TIED`, with no crown/trophy;
- attribution is rendered only in settled mode;
- zero-vote rows say `Nobody took this one`;
- `You didn’t vote this time` appears for latecomers;
- Copy result and Copy link have distinct clipboard payloads/statuses;
- reduced motion does not remove result content;
- all interactive controls expose accessible names and minimum target classes/styles.

- [ ] **Step 2: Run component tests and confirm failure**

```bash
pnpm --filter web exec vitest run src/race/settled-reveal.test.tsx
```

Expected: FAIL because the shared component is not implemented.

- [ ] **Step 3: Add or confirm the dialog primitive through the shadcn CLI**

Use the project’s configured shadcn CLI/registry and packages/ui location. Restyle the primitive to the handoff’s 26px modal radius, borders, colors, focus ring, and button sizing; do not retain shadcn defaults where they conflict.

- [ ] **Step 4: Implement the settled reveal**

Use semantic headings, sections, lists, visible counts, voter chips, explicit tie copy, and the one-tangerine rule. Add a first-settle class/state that does not gate information and is disabled under `prefers-reduced-motion`.

- [ ] **Step 5: Implement clipboard actions**

Use the existing clipboard/status pattern. Copy result writes only the reveal payload and announces `Result copied`; Copy link writes only the URL and announces `Link copied`.

- [ ] **Step 6: Run component tests and lints**

```bash
pnpm --filter web exec vitest run src/race/settled-reveal.test.tsx
pnpm exec biome check apps/web/src/race packages/ui/src/components
```

Expected: PASS with no new lint errors.

- [ ] **Step 7: Commit shared reveal UI**

```bash
git add packages/ui/src/components apps/web/src/race packages/ui/src/styles apps/web/src/index.css
git commit -m "feat: add accessible settled reveal UI"
```

### Task 6: Wire creator close/reopen and voter settled routes

**Files:**
- Modify: `apps/web/src/app/p/[pollId]/vote-page.tsx`
- Modify: `apps/web/src/app/p/[pollId]/voter-race.tsx`
- Modify: `apps/web/src/app/polls/[pollId]/creator-poll.tsx`
- Modify: `apps/web/src/app/p/[pollId]/page.tsx`
- Modify: `apps/web/src/app/polls/[pollId]/page.tsx`
- Modify: corresponding `vote-page.test.tsx`, `creator-poll.test.tsx`, and route tests

**Interfaces:**
- Consumes: lifecycle mutations and `SettledReveal`.
- Produces: creator End voting, confirmed reopen with native datetime default, and settled reveal for both voters and creators.

- [ ] **Step 1: Add failing route/component tests**

Cover creator End voting, non-owner absence/rejection, settled creator rendering, voter-after-vote reveal, latecomer reveal, reopen confirmation, cancel path, default 24-hour datetime, and successful reopen refresh.

- [ ] **Step 2: Run focused route tests and confirm failure**

```bash
pnpm --filter web exec vitest run src/app/p/[pollId]/vote-page.test.tsx src/app/polls/[pollId]/creator-poll.test.tsx
```

Expected: FAIL on missing settled route/control behavior.

- [ ] **Step 3: Wire the closed voter path**

Replace the generic closed dead end with the settled reveal when response data is available. Keep the no-vote latecomer state neutral and remove open-only ballot/suggestion actions.

- [ ] **Step 4: Wire creator End voting**

Add the mutation to the existing creator dock, show a pending state, refresh to the settled model, and preserve focus/status announcements.

- [ ] **Step 5: Wire creator reopen**

Show a confirmation dialog, then a native local datetime input prefilled 24 hours ahead. Validate before mutation, submit the selected instant, close the dialog, and return to the open race after success.

- [ ] **Step 6: Run route tests and type checks**

```bash
pnpm --filter web exec vitest run src/app/p/[pollId]/vote-page.test.tsx src/app/polls/[pollId]/creator-poll.test.tsx
pnpm --filter web check-types
pnpm --filter @tiebreak-app/api check-types
```

Expected: PASS with no type errors.

- [ ] **Step 7: Commit route integration**

```bash
git add apps/web/src/app/p apps/web/src/app/polls
git commit -m "feat: wire F9 close reveal and reopen flows"
```

### Task 7: Update README and board, then run full automated verification

**Files:**
- Modify: `README.md`
- Modify: `docs/FEATURES.md`
- Modify: any focused tests required by verification failures only

**Interfaces:**
- Consumes: completed F9 behavior and approved DC2 decisions.
- Produces: documented copy payloads/decisions, F9 marked complete, Now moved to F10 Hardening.

- [ ] **Step 1: Add failing documentation checks if the repository has documentation tests**

If no documentation test exists, inspect the exact README decision section and make the content change directly; do not add a test solely for prose.

- [ ] **Step 2: Document F9 decisions in README**

Record first-settle-only motion, tie-first design, butter/no-crown tie treatment, neutral latecomer note, UTC/read-time settlement, reopen confirmation plus 24-hour default, and both exact Copy result payload contracts. Preserve `Suggested by X`.

- [ ] **Step 3: Update the board**

Check F9 and move `Now` to F10 Hardening in `docs/FEATURES.md`. Do not check or start F10.

- [ ] **Step 4: Run the full automated suite**

```bash
pnpm test
pnpm check-types
pnpm exec biome check .
```

Expected: all tests, type checks, and lint checks pass without unrelated formatting churn.

- [ ] **Step 5: Commit documentation and verification fixes**

```bash
git add README.md docs/FEATURES.md
git commit -m "docs: record F9 reveal decisions"
```

### Task 8: Run browser verification and complete review gates

**Files:**
- Modify only if a focused verification failure identifies an F9 defect.
- Review: branch diff and all F9 commits.

**Interfaces:**
- Consumes: complete F9 branch.
- Produces: verified, review-ready branch with no F10 work.

- [ ] **Step 1: Start the app using the project’s existing dev command**

Run the documented app/dev command and use the real browser tooling. Do not use the handoff prototypes as the application under test.

- [ ] **Step 2: Verify the required scenarios**

Check:

- meal-out clear winner with named attribution and Copy result;
- lake-weekend tie with both butter cards, no crown, and tangerine Copy result;
- creator End voting settles immediately;
- reopen requires explicit confirmation and uses a new closing datetime defaulted 24 hours ahead;
- closed voter and neutral latecomer paths;
- reduced-motion result retains identical information.

- [ ] **Step 3: Run deslop on the branch diff**

Use the deslop skill to remove unnecessary generated/commentary slop without changing specified behavior or design.

- [ ] **Step 4: Run verification-before-completion**

Use verification-before-completion to check tests, types, lint, browser evidence, board state, README payloads, and branch scope. Fix any concrete F9 issue it finds.

- [ ] **Step 5: Request code review**

Use requesting-code-review on the slice branch, addressing review findings before publication.

- [ ] **Step 6: Push and open the PR**

Run:

```bash
git push -u origin slice/f9-close-and-reveal
gh pr create --title "F9: Close and reveal" --body-file /tmp/f9-pr-body.md
```

The PR body must include what landed, the named spec/handoff files used, DC2 decisions, and a short test plan. Do not merge. Return the PR URL and stop.
