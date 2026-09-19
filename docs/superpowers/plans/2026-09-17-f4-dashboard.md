# F4 Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the placeholder creator dashboard with an authenticated, data-backed empty or populated triage dashboard matching handoff screens 04 and 05.

**Architecture:** Add a protected `dashboard` tRPC query that loads only the current creator's polls with options and votes. A pure view-model builder derives counts and ordering, while a shared React presentation component renders the empty first-run state or the populated featured/open/settled sections.

**Tech Stack:** Next.js 16.3, React, tRPC, Drizzle ORM, PostgreSQL, TanStack React Query, Tailwind CSS v4, Vitest, Testing Library, packages/ui.

**Spec:** `docs/superpowers/specs/2026-09-17-f4-dashboard-design.md`

## Global Constraints

- Implement exactly F4; do not implement poll creation, sharing, voting, moderation, or live results.
- Empty first run has one tangerine `New poll` action, no fabricated poll data, and no secondary example link.
- Populated dashboard features the open poll closing soonest and shows pending-suggestion counts.
- Settled cards use cream-deep surfaces and quieter cocoa-faint outlines.
- Copy says `Suggested by X`, never `write-in`.
- `tiebreak.test` is mock display only.
- Use Gabarito + Karla, the existing tokens, 22px card radius, 2.5px borders, and the existing 3px teal focus ring.
- Keep the dashboard responsive from 320px with no horizontal scrolling and use skeletons instead of spinners.
- Never add email/password authentication or another provider.

---

### Task 1: Add Dashboard View-Model Derivation

**Files:**
- Create: `packages/api/src/dashboard.ts`
- Create: `apps/web/src/app/dashboard/dashboard-logic.test.ts`

**Interfaces:**
- Consumes: `Poll`, `Option`, and `Vote` rows from `@tiebreak-app/db`.
- Produces: `buildDashboardViewModel(rows)` returning `{ open, settled, featured, counts }`, with each card carrying its poll identity, title, status, closes/settled dates, share URL, vote count, pending suggestion count, and winner result when settled.

- [ ] **Step 1: Write failing derivation tests**

Create row fixtures covering pizza-night, a second open poll, one zero-vote poll, and one settled poll. Assert that:

```ts
const result = buildDashboardViewModel(rows);

expect(result.counts).toEqual({ open: 3, settled: 1 });
expect(result.featured?.id).toBe("pizza-night");
expect(result.featured?.voteCount).toBe(11);
expect(result.featured?.pendingSuggestionCount).toBe(1);
expect(result.settled[0]?.result).toBe("Thursday 24 September won");
```

Also assert that a vote for a pending suggestion is excluded, the featured poll is the earliest open `closesAt`, and an empty row list returns `featured: null` with empty arrays.

- [ ] **Step 2: Run the focused test and verify failure**

Run: `pnpm --filter web exec vitest run src/app/dashboard/dashboard-logic.test.ts`

Expected: FAIL because `buildDashboardViewModel` does not exist.

- [ ] **Step 3: Implement the minimal pure mapper**

In `packages/api/src/dashboard.ts`, define explicit serializable view-model types. Group rows by poll id, count votes whose option is not pending, count pending suggestion options, sort open polls by ascending `closesAt`, and derive the settled result from the highest vote count without changing the settled schema. If a settled poll has a tie, return a neutral result string rather than crowning a winner.

- [ ] **Step 4: Run the focused test and verify success**

Run: `pnpm --filter web exec vitest run src/app/dashboard/dashboard-logic.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit the derivation unit**

```bash
git add packages/api/src/dashboard.ts apps/web/src/app/dashboard/dashboard-logic.test.ts
git commit -m "feat: derive dashboard poll summaries"
```

### Task 2: Add the Protected Dashboard Query

**Files:**
- Modify: `packages/api/src/routers/index.ts`
- Create: `apps/web/src/app/dashboard/dashboard-query.test.ts`

**Interfaces:**
- Consumes: `ctx.session.user.id`, `ctx.db.query.polls.findMany`, and `buildDashboardViewModel`.
- Produces: protected `dashboard` query returning the `DashboardViewModel` from Task 1.

- [ ] **Step 1: Write the failing procedure/scoping test**

Use the web Vitest runner to call the app router with a fake context whose `db.query.polls.findMany` is a spy. Assert the query uses the session user id as its only creator filter and requests `options` and `votes` relations. Assert the returned rows pass through `buildDashboardViewModel`.

- [ ] **Step 2: Run the focused test and verify failure**

Run: `pnpm --filter web test -- src/app/dashboard/dashboard-query.test.ts`

Expected: FAIL because the `dashboard` procedure does not exist.

- [ ] **Step 3: Implement the protected procedure**

Add `dashboard: protectedProcedure.query(...)` to the app router. Use Drizzle relational query syntax:

```ts
ctx.db.query.polls.findMany({
  where: { creatorId: ctx.session.user.id },
  with: { options: true, votes: true },
});
```

Pass the result to `buildDashboardViewModel`. Do not expose guest fixture data or query by creator display name.

- [ ] **Step 4: Run API tests and typecheck**

Run: `pnpm --filter web test -- src/app/dashboard/dashboard-logic.test.ts src/app/dashboard/dashboard-query.test.ts` and `pnpm --filter @tiebreak-app/api check-types`.

Expected: PASS with no TypeScript errors.

- [ ] **Step 5: Commit the protected query**

```bash
git add packages/api/src/routers/index.ts apps/web/src/app/dashboard/dashboard-query.test.ts
git commit -m "feat: expose creator dashboard query"
```

### Task 3: Build the Empty and Populated Dashboard Presentation

**Files:**
- Create: `apps/web/src/app/dashboard/dashboard-view.tsx`
- Create: `apps/web/src/app/dashboard/dashboard-view.test.tsx`
- Create: `apps/web/src/app/polls/new/page.tsx` as an empty typed-route shell only; F5 owns its UI and behavior.
- Modify: `packages/ui/src/components/wordmark.tsx` if a cocoa-dot override is needed without changing other screens

**Interfaces:**
- Consumes: the serializable `DashboardViewModel` from `@tiebreak-app/api/dashboard` and an `onNewPoll`/link destination of `/polls/new`.
- Produces: accessible dashboard markup with an empty branch and populated featured/open/settled branches.

- [ ] **Step 1: Write failing component tests**

Render the component with empty and populated view models. Assert:

```ts
expect(screen.getByRole("heading", { name: "Call it for the crew." })).toBeInTheDocument();
expect(screen.getByRole("link", { name: /new poll/i })).toHaveAttribute("href", "/polls/new");
expect(screen.queryByText(/pizza night/i)).not.toBeInTheDocument();
```

For populated data, assert the `Needs you`, `Still open`, and `Settled` sections; `Closing soonest`; the featured suggestion count; the zero-vote card; settled result copy; and no more than one visible tangerine role marker. Assert the decorative illustration is `aria-hidden`.

- [ ] **Step 2: Run the focused test and verify failure**

Run: `pnpm --filter web test -- src/app/dashboard/dashboard-view.test.tsx`

Expected: FAIL because the presentation component does not exist.

- [ ] **Step 3: Implement the handoff presentation**

Implement focused helpers in the same file:

- `EmptyDashboard` with the exact handoff headline, lead copy, CTA, ordered steps, dashed divider, ghost-card illustration, and cocoa wordmark dot.
- `PollCard` with open/settled variants, status text, vote counts, pending suggestion badge, and settled result metadata.
- `PopulatedDashboard` with the page title/count, featured block, open grid, and settled grid.

Use `Link` only for the real `/polls/new` action and existing app destinations. Do not create fake poll links or a nonfunctional `Copy link` control. Use a disabled or omitted copy action according to the approved design. Keep all interactive controls at least 44px high and preserve the global teal focus styles.

- [ ] **Step 4: Run component tests and formatting**

Run: `pnpm --filter web test -- src/app/dashboard/dashboard-view.test.tsx` and `pnpm exec biome check apps/web/src/app/dashboard/dashboard-view.tsx apps/web/src/app/dashboard/dashboard-view.test.tsx`.

Expected: PASS with no formatting errors.

- [ ] **Step 5: Commit the presentation**

```bash
git add apps/web/src/app/dashboard/dashboard-view.tsx apps/web/src/app/dashboard/dashboard-view.test.tsx packages/ui/src/components/wordmark.tsx
git commit -m "feat: add F4 dashboard states"
```

### Task 4: Wire the Creator Route and Preserve Guest Mode

**Files:**
- Modify: `apps/web/src/app/dashboard/dashboard.tsx`
- Modify: `apps/web/src/app/dashboard/page.tsx` if metadata or route props need adjustment
- Modify: `apps/web/src/app/dashboard/page.test.tsx`

**Interfaces:**
- Consumes: `trpc.dashboard.queryOptions()` and `DashboardView`.
- Produces: authenticated creator dashboard with query loading state, empty state, populated state, and unchanged guest routing.

- [ ] **Step 1: Write failing route/client tests**

Extend dashboard tests so guest mode still bypasses `getSession`. Add a component-level test for the creator dashboard with the tRPC query mocked to return an empty view model and another populated view model. Assert the loading branch uses skeletons and does not render a spinner.

- [ ] **Step 2: Run focused tests and verify failure**

Run: `pnpm --filter web test -- src/app/dashboard/page.test.tsx src/app/dashboard/dashboard-view.test.tsx`

Expected: FAIL because the creator component still renders `privateData` and has no dashboard query/loading branch.

- [ ] **Step 3: Wire the dashboard query**

Replace the placeholder `privateData` query with `trpc.dashboard.queryOptions()`. Render `DashboardView` once data is available, render handoff-sized skeleton blocks while loading, and render a concise accessible error message on query failure. Do not alter the `guest=1` branch or its session bypass.

- [ ] **Step 4: Run web tests and typecheck**

Run: `pnpm --filter web test -- src/app/dashboard/page.test.tsx src/app/dashboard/dashboard-view.test.tsx src/app/dashboard/guest-dashboard.test.tsx` and `pnpm --filter web check-types`.

Expected: PASS; guest tests remain green and the creator route has no TypeScript errors.

- [ ] **Step 5: Commit route integration**

```bash
git add apps/web/src/app/dashboard/dashboard.tsx apps/web/src/app/dashboard/page.tsx apps/web/src/app/dashboard/page.test.tsx
git commit -m "feat: wire creator dashboard data"
```

### Task 5: Audit UI Primitives Against Handoff

**Files:**
- Inspect: `components.json` and existing files under `packages/ui/src/components/`
- Modify: `packages/ui/src/components/` and `packages/ui/src/styles/globals.css` only when the audit identifies a concrete missing primitive or token.

**Interfaces:**
- Consumes: existing `packages/ui` component conventions and `components.json`.
- Produces: only the primitives actually needed by the F4 implementation, restyled to the handoff tokens.

- [ ] **Step 1: Inspect existing registry configuration**

Run the shadcn project-registry inspection and search commands. Do not add a primitive that the dashboard does not use. Prefer the existing `Button`, `Skeleton`, and `Wordmark` components if they satisfy the behavior.

- [ ] **Step 2: Add missing primitives through the CLI**

Use the generated `shadcn` add command for `packages/ui` for each missing required primitive, then restyle it to the existing tokens. If no primitive is missing, make no UI package change. Do not allow shadcn defaults to override 22px radius, 2.5px borders, one tangerine object per screen, or 3px teal focus.

- [ ] **Step 3: Run the UI audit**

Run the shadcn audit checklist after all generated components are added. Remove any unused generated files before committing.

- [ ] **Step 4: Commit necessary UI changes**

```bash
git add packages/ui
git commit -m "chore: align dashboard ui primitives"
```

### Task 6: Board and Design Decision Documentation

**Files:**
- Modify: `docs/FEATURES.md`
- Modify: `README.md`

**Interfaces:**
- Consumes: the completed F4 implementation and approved First Run decisions.
- Produces: board status showing F4 complete and README trade-offs for DC3.

- [ ] **Step 1: Write the documentation assertions/checklist**

Before editing, confirm the README records these trade-offs: the empty state focuses solely on `New poll`; ghost cards teach the shape without fabricated poll data; the creator dashboard uses database-owned polls while guest mode remains seeded and read-only; the dashboard grows from empty to triage through the same featured/open/settled grouping.

- [ ] **Step 2: Update the board**

Change only the board status needed for this slice: check F4 and move `Now` to `F5 Create and share`. Leave later statuses and locked decisions unchanged.

- [ ] **Step 3: Run documentation checks**

Run `git diff --check` and inspect the exact diff to ensure no spec or later-slice status changed.

- [ ] **Step 4: Commit documentation**

```bash
git add docs/FEATURES.md README.md
git commit -m "docs: record F4 dashboard decisions"
```

### Task 7: Verify, Deslop, Review, and Open the PR

**Files:**
- Modify only files already listed above if verification reveals a real F4 defect.

- [ ] **Step 1: Run the complete required checks**

Run:

```bash
pnpm --filter web test
pnpm check-types
pnpm build
git diff --check main...HEAD
```

Expected: all commands pass. Record any environment-only limitation rather than claiming success.

- [ ] **Step 2: Run the real browser pass**

Start the existing dev server and inspect both creator states at desktop and mobile widths. Verify empty first-run reaches the `New poll` action, populated triage features the earliest closing open poll, settled cards are visually quieter, keyboard focus is visible, and no horizontal scroll appears at 320px.

- [ ] **Step 3: Run the web-design and code cleanup review**

Use `web-design-guidelines` against the implemented UI and `deslop` against `git diff main...HEAD`. Remove unnecessary abstractions, comments, generated files, or styling drift without changing behavior.

- [ ] **Step 4: Commit any final fixes**

Stage the concrete files changed by the verified finding, then commit with `git commit -m "fix: polish F4 dashboard verification findings"`.

- [ ] **Step 5: Request code review**

Use `requesting-code-review` and review findings against the F4 spec, handoff screens 04/05, and WCAG 2.2 AA requirements. Fix concrete findings and rerun the relevant checks.

- [ ] **Step 6: Push and open the PR**

Inspect `git status`, `git diff`, `git log --oneline -10`, and the diff from `main`, then run:

```bash
git push -u origin slice/f4-dashboard
gh pr create --title "F4: Dashboard" --body "$(cat <<'EOF'
## What landed
- Added the authenticated empty and populated dashboard states.
- Added server-side creator-scoped poll summaries with derived counts.
- Preserved the seeded read-only guest dashboard.

## Sources used
- `spec/core-requirements.md` Dashboard
- `spec/design-challenges.md` First Run
- `docs/design_handoff_tiebreak/README.md` screens 04 and 05
- `Empty Dashboard - 1280.dc.html`
- `Dashboard - Morgan's Polls 1280.dc.html`
- `guidance/patterns.md` Loading, Empty & Edge States

## DC3 decisions
- Empty first run focuses solely on `New poll`.
- Ghost cards teach the product shape without fabricated data.
- Guest mode stays seeded/read-only while creator data is database-scoped.

## Test plan
- Vitest dashboard derivation and UI tests
- Web test suite, typecheck, and production build
- Desktop/mobile browser pass for empty and populated dashboards
EOF
)"
```

Stop after returning the PR URL. Do not merge the PR or begin F5.
