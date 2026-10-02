# F6 Vote and Confirm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the public phone-first voter flow from identity through confirmed vote cast, with casual browser-level duplicate prevention and server-enforced vote integrity.

**Architecture:** Add public tRPC read/cast procedures over the existing Drizzle schema, and render a new `/p/[pollId]` client route. The browser owns a poll-scoped localStorage token; the server validates that token, poll state, option ownership, and uniqueness before inserting a vote. The client stops at a cast-success state and never implements the F8 post-vote race.

**Tech Stack:** Next.js 16 App Router, React, tRPC, TanStack Query, Drizzle/Postgres, Vitest, Testing Library, existing `packages/ui` primitives, hosted DiceBear Micah avatars.

**Spec:** `docs/superpowers/specs/2026-10-01-f6-vote-and-confirm-design.md`

## Global Constraints

- Implement only F6; do not add the post-vote race, suggestions, live results, or any F7/F8 behavior.
- Match `Vote Page - 375.dc.html` and `Vote Page - Confirm 375.dc.html`; never port `support.js`.
- Voters do not authenticate; creator auth remains Google OAuth only.
- Votes are final and server rules apply to settled polls and duplicate voter tokens.
- Use localStorage tokens scoped to a poll; document that this is casual prevention, not forensic identity.
- Use DiceBear Micah with the four exact tint values and a tinted-circle image fallback.
- WCAG 2.2 AA: native fieldset/radios, associated errors, first-invalid focus, visible 3px teal focus, modal focus trap and restoration.
- All text and spacing use existing rem-based tokens; no extra dependencies unless required by the approved design.

---

### Task 1: Define Vote API Behavior

**Files:**
- Modify: `packages/api/src/polls.ts`
- Modify: `packages/api/src/routers/index.ts`
- Test: `packages/api/src/polls.test.ts`

**Interfaces:**
- `polls.getVotePage({ pollId, voterToken })` returns `{ poll, alreadyVoted }`, where `poll` contains only public poll metadata and approved ballot options.
- `polls.castVote({ pollId, optionId, voterName, voterAvatar, voterToken })` returns `{ pollId, voteId }` on first cast and throws clean `NOT_FOUND`, `CONFLICT`, or `BAD_REQUEST` errors on invalid requests.

- [x] **Step 1: Write failing caller tests** for open poll reads, missing poll, already-voted token, successful cast, invalid option, settled poll, and duplicate token.
- [x] **Step 2: Run `pnpm --filter @tiebreak-app/api exec vitest run src/polls.test.ts`** and confirm the new procedures are missing/failing.
- [x] **Step 3: Add Zod schemas and public procedures.** Read a poll with approved/creator options only, compare `closesAt` with `new Date()`, and use a count/existence query for `voterToken`. In `castVote`, acquire the poll-scoped transaction advisory lock before checking for an existing vote and inserting; verify the option belongs to the poll and is ballot-visible, reject expired/settled polls and an existing poll/token pair, then insert a vote in a transaction with a generated UUID and `new Date()`.
- [x] **Step 4: Handle the unique constraint as `CONFLICT`** so concurrent/retry casts cannot leak a database error.
- [x] **Step 5: Run the focused API tests and then the full API test file; expect PASS.**
- [x] **Step 6: Commit:** `git add packages/api/src/polls.ts packages/api/src/routers/index.ts packages/api/src/polls.test.ts && git commit -m "feat: add public vote procedures"`

### Task 2: Add Vote-Page Data Helpers

**Files:**
- Create: `apps/web/src/app/p/[pollId]/vote-helpers.ts`
- Test: `apps/web/src/app/p/[pollId]/vote-helpers.test.ts`

**Interfaces:**
- `getVoterToken(pollId: string): string` reads `tiebreak:voter:${pollId}` in the browser and creates a random UUID when absent.
- `getAvatarUrl(seed: string, tint: Tint): string` builds the encoded `https://api.dicebear.com/9.x/micah/svg` URL.
- `TINTS` is the exact ordered list peach `f8c9b9`, teal `cbe2d8`, butter `f6e0a4`, lilac `e3d2f2`.

- [x] **Step 1: Write failing helper tests** for stable token reuse, token persistence, exact tint order, URL encoding for names containing spaces/special characters, and unavailable storage.
- [x] **Step 2: Run the focused helper test and confirm failure.**
- [x] **Step 3: Implement browser-safe helpers.** Use `crypto.randomUUID()` when available, preserve a generated token in localStorage when possible, fall back to an ephemeral token when storage is unavailable, and build the URL with `URL`/`searchParams` rather than string concatenation.
- [x] **Step 4: Run the focused helper tests; expect PASS.**
- [x] **Step 5: Commit:** `git add apps/web/src/app/p/[pollId]/vote-helpers.ts apps/web/src/app/p/[pollId]/vote-helpers.test.ts && git commit -m "feat: add voter identity helpers"`

### Task 3: Build the Vote Screen and Confirmation Dialog

**Files:**
- Create: `apps/web/src/app/p/[pollId]/page.tsx`
- Create: `apps/web/src/app/p/[pollId]/vote-page.tsx`
- Test: `apps/web/src/app/p/[pollId]/vote-page.test.tsx`

**Interfaces:**
- `VotePage` receives `pollId` and renders loading, missing/closed, already-voted, form, confirm dialog, cast-success, and cast-error states.
- The form state is `{ name: string; face: string; tint: Tint; optionId: string; attempted: boolean; confirmOpen: boolean }`.

- [x] **Step 1: Write failing component tests** for an empty initial ballot, required name/selection CTA gating, CTA label restating the choice, six face buttons, four tint controls, selected ballot semantics, and cast success.
- [x] **Step 2: Add failing accessibility tests** for `aria-describedby` errors, first-invalid focus, dialog focus on open, Escape/backdrop/Go-back restore, and Tab wrap.
- [x] **Step 3: Run the focused component test and confirm failure.**
- [x] **Step 4: Implement the route shell.** Read the poll with `trpc.polls.getVotePage.queryOptions({ pollId, voterToken })`, use descriptive metadata, provide a skip link and `<main>`, and avoid auth redirects.
- [x] **Step 5: Implement the identity card.** Use visible labels, six circular Micah buttons with `role="radio"` and `aria-checked`, four tint buttons with the same semantics, selected face butter ring, tint recoloring, and `onError` fallback to the tint background.
- [x] **Step 6: Implement the ballot.** Use a `<fieldset>`/`<legend>` and native radio inputs with 44px hit areas. Start with no checked option. Selected rows use teal fill, cream label, cocoa mark, and visible check.
- [x] **Step 7: Implement validation and sticky CTA.** Keep the CTA disabled until trimmed name and option exist; when attempted invalid, show exact handoff errors, associate them, and focus the first invalid field. Enabled copy must be `Cast my vote for ${option.label}`.
- [x] **Step 8: Implement the confirm bottom sheet.** Use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, the exact copy and panel values, focus trap, Escape/backdrop/Go-back close, and CTA focus restoration.
- [x] **Step 9: Implement cast mutation.** Pass the stable localStorage token, trim the name, preserve state on failure, show plain-language retry feedback, and render a non-race success state on success.
- [x] **Step 10: Run focused component tests; expect PASS.**
- [x] **Step 11: Commit:** `git add apps/web/src/app/p/[pollId] && git commit -m "feat: build voter ballot and confirmation"`

### Task 4: Verify Data and Browser Return States

**Files:**
- Modify: `apps/web/src/app/p/[pollId]/vote-page.tsx`
- Test: `apps/web/src/app/p/[pollId]/vote-page.test.tsx`

- [x] **Step 1: Write failing tests** for an existing token returning `already-voted`, a settled poll showing no ballot, and a server conflict keeping the entered form values.
- [x] **Step 2: Run focused tests and confirm failure.**
- [x] **Step 3: Implement those states** with a clear announced heading/status and no second cast affordance.
- [x] **Step 4: Run the entire web test suite and type check; expect PASS.**
- [x] **Step 5: Commit:** `git add apps/web/src/app/p/[pollId]/vote-page.tsx apps/web/src/app/p/[pollId]/vote-page.test.tsx && git commit -m "test: cover returning voters and cast conflicts"`

### Task 5: Document and Update the Board

**Files:**
- Modify: `README.md`
- Modify: `docs/FEATURES.md`

- [x] **Step 1: Add the voter-token trade-off** to the README: a poll-scoped localStorage token prevents refresh/retry duplicates and is enforced by API serialization, with the database index as a row-level backstop; a determined person can use another browser; poll IDs are unguessable public-link access control.
- [x] **Step 2: Check F6 and move Now to F7** without changing any other board status.
- [x] **Step 3: Run `git diff --check` and inspect the complete branch diff.**
- [x] **Step 4: Commit:** `git add README.md docs/FEATURES.md && git commit -m "docs: complete F6 vote slice"`

### Task 6: Final Verification and Review

**Files:**
- No new production files; review the branch diff.

- [x] **Step 1: Run `pnpm test`, `pnpm check-types`, and `pnpm build`; fix only F6 failures.**
- [x] **Step 2: Run the deslop checklist on the branch diff; remove unnecessary abstractions/comments without changing behavior.**
- [x] **Step 3: Start the Next dev server and run a real 375px browser pass:** open poll, name/select face/tint, choose option, confirm, cast, refresh, verify already-voted. Also check keyboard focus and a failed/duplicate cast.
- [x] **Step 4: Run the verification-before-completion checklist and record command results.**
- [x] **Step 5: Request code review for the slice and resolve findings.**
- [x] **Step 6: Push `slice/f6-vote-and-confirm` and open one PR titled `F6: Vote and confirm` with the landed changes, named spec/handoff files, and short test plan. Do not merge.**
