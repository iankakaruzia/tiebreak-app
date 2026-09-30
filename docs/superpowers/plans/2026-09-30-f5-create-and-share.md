# F5 Create and Share Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the authenticated poll creation form and real share step required by F5.

**Architecture:** A protected tRPC mutation validates and transactionally persists a poll and its creator options. A client page owns the draft form and switches to a share view after the mutation returns the actual poll URL.

**Tech Stack:** Next.js 16 App Router, React, tRPC, Zod, Drizzle/Postgres, Vitest, Testing Library, existing Base UI/shadcn primitives, Tailwind v4.

**Spec:** `docs/superpowers/specs/2026-09-30-f5-create-and-share-design.md`

## Global Constraints

- Implement exactly F5; do not start F6 or later slices.
- Google OAuth only; do not add email/password authentication.
- Copy says “Suggested by X”, never “write-in”.
- `tiebreak.test` is mock display only; copy the real URL.
- Handoff values beat shadcn defaults: cream tabletop, cocoa outlines, 22px cards, pill controls, one tangerine object per screen, 3px teal focus.
- WCAG 2.2 AA applies: visible labels, associated errors, real radio/switch controls, keyboard access, and status announcements.
- Never port `support.js`.

### Task 1: Record the approved design

**Files:**
- Create: `docs/superpowers/specs/2026-09-30-f5-create-and-share-design.md`
- Create: `docs/superpowers/plans/2026-09-30-f5-create-and-share.md`

- [ ] Write the approved design and plan.
- [ ] Commit with `docs: plan F5 create and share`.

### Task 2: Add the protected create mutation

**Files:**
- Create: `packages/api/src/polls.ts`
- Create: `packages/api/src/polls.test.ts`
- Modify: `packages/api/src/routers/index.ts`

**Interface:** `polls.create` accepts `{ title, options, closesAt, type, maxChoices, suggestionsEnabled }` and returns `{ id, title, shareUrl, closesAt }`.

- [ ] Write failing tests for unauthenticated rejection, invalid title/options/closing time, invalid max choices, and valid transactional persistence.
- [ ] Run `pnpm --filter @tiebreak-app/api exec vitest run src/polls.test.ts` and verify the expected failures.
- [ ] Implement Zod validation and the protected tRPC mutation using the existing context and schema.
- [ ] Generate an opaque UUID, build the request-origin `/p/<id>` URL, insert the poll and creator options in one transaction, and return the share payload.
- [ ] Run the focused tests and package type check.
- [ ] Commit with `feat: add poll creation mutation`.

### Task 3: Build the create form

**Files:**
- Create: `apps/web/src/app/polls/new/create-poll.tsx`
- Create: `apps/web/src/app/polls/new/create-poll.test.tsx`
- Modify: `apps/web/src/app/polls/new/page.tsx`

- [ ] Write failing component tests for visible labels, required fields, adding/removing options, pick mode, suggestions switch, inline validation, and first-invalid focus.
- [ ] Run the focused component tests and verify they fail for missing UI behavior.
- [ ] Implement the form with local state, native inputs, fieldset/legend groups, real radio buttons, and a real switch.
- [ ] Implement inline validation for title, option count/content/duplicates, closing time, and pick limit with `aria-describedby` and focus management.
- [ ] Match screen 06 using existing tokens and primitives: 40rem layout, pill fields, 44px remove controls, dashed add action, teal selection, and tangerine-deep Create poll.
- [ ] Run focused tests, type checks, and Biome formatting.
- [ ] Commit with `feat: add poll creation form`.

### Task 4: Add the share state

**Files:**
- Modify: `apps/web/src/app/polls/new/create-poll.tsx`
- Modify: `apps/web/src/app/polls/new/create-poll.test.tsx`

- [ ] Write failing tests for create-to-share transition, full URL clipboard payload, truncation styling, successful status announcement, clipboard failure, and dashboard navigation.
- [ ] Run the focused tests and verify the new assertions fail.
- [ ] Render the share state from the mutation result with the Poll created pill, title, “Paste this into the chat.”, truncated URL bar, Copy link, status, closing note, and Back to dashboard.
- [ ] Copy the returned real URL and set `Link copied` only after a successful clipboard write.
- [ ] Run the focused tests and type checks.
- [ ] Commit with `feat: add poll share step`.

### Task 5: Update project tracking and verify

**Files:**
- Modify: `docs/FEATURES.md`
- Modify: `README.md`

- [ ] Document the real URL/share-state choice in the README.
- [ ] Check F5 and move `Now` to `F6 Vote and confirm` in the board.
- [ ] Run `pnpm run check-types`, `pnpm run test`, `pnpm run check`, and `pnpm run build`.
- [ ] Run a browser pass through create, share, Copy link, and the status announcement on desktop and narrow widths.
- [ ] Run `deslop` on the branch diff and fix any unnecessary code.
- [ ] Commit with `docs: mark F5 complete`.

### Task 6: Review and publish the branch

- [ ] Request code review for the complete branch and address Critical/Important findings.
- [ ] Verify the final diff contains only F5 work and all required checks are fresh.
- [ ] Push `slice/f5-create-and-share`.
- [ ] Open PR titled `F5: Create and share` with the requested summary, source files, and test plan.
- [ ] Do not merge to `main`.
