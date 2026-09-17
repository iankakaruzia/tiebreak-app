# F3 Landing and Guest Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the starter home page with the specified Tiebreak landing page and let visitors open Morgan's seeded dashboard in read-only guest mode without authentication.

**Architecture:** Keep the landing page public and render it as a server component using existing UI primitives and CSS tokens. Add a small guest dashboard presentation component that consumes the checked-in sample fixture, while the existing `/dashboard` page preserves its authenticated creator path and only bypasses the session redirect for the explicit `guest=1` query. No new database or auth behavior is introduced.

**Tech Stack:** Next.js 16 App Router, React, TypeScript, Tailwind CSS v4, existing `@tiebreak-app/ui` components, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-09-16-f3-landing-and-guest-design.md`

## Global Constraints

- Implement exactly F3; do not implement dashboard management or any F4 interaction.
- Recreate `docs/design_handoff_tiebreak/Landing - 1280.dc.html`; do not port `support.js`.
- Use the existing Gabarito/Karla fonts, Tiebreak tokens, cocoa outlines, 22px cards, pill controls, 3px teal focus ring, paper grain, and one tangerine object per screen.
- Copy must say “Suggested by X”, never “write-in”.
- Guest mode is read-only, account-free, and opens Morgan’s seeded sample dashboard.
- WCAG 2.2 AA applies: semantic landmarks, skip link, keyboard focus, correct heading order, text alternatives for decorative art, and rem-based responsive sizing.
- Do not add email/password auth or change Better Auth provider behavior.

---

### Task 1: Add F3 route and landing behavior tests

**Files:**
- Create: `apps/web/src/app/page.test.tsx`
- Create: `apps/web/src/app/dashboard/guest-dashboard.test.tsx`
- Create: `apps/web/src/app/dashboard/page.test.tsx`

**Interfaces:**
- Produces executable expectations for the public landing page, guest links, guest dashboard content, and protected creator redirect.

- [ ] **Step 1: Write the failing landing test**

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import Home from "./page";

describe("landing page", () => {
  test("explains Tiebreak and exposes both guest entry points", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Stop the group chat going in circles",
    );
    expect(screen.getAllByRole("link", { name: /try as guest/i })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /try as guest/i })[0]).toHaveAttribute(
      "href",
      "/dashboard?guest=1",
    );
    expect(screen.getByRole("link", { name: /^sign up$/i })).toHaveAttribute(
      "href",
      "/signup",
    );
    expect(screen.getByRole("link", { name: /^log in$/i })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.queryByText(/testimonial|press|trusted by/i)).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `pnpm --filter web test -- page.test.tsx`

Expected: FAIL because the starter home page lacks the landing heading and guest links.

- [ ] **Step 3: Write the failing guest component test**

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import GuestDashboard from "./guest-dashboard";

describe("GuestDashboard", () => {
  test("shows Morgan's seeded polls as read-only sample content", () => {
    render(<GuestDashboard />);

    expect(screen.getByRole("heading", { name: /morgan's polls/i })).toBeInTheDocument();
    expect(screen.getByText(/pizza night/i)).toBeInTheDocument();
    expect(screen.getByText(/sample mode/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /new poll/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /end voting/i })).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Run the guest test and verify it fails**

Run: `pnpm --filter web test -- guest-dashboard.test.tsx`

Expected: FAIL because the guest dashboard component does not exist.

- [ ] **Step 5: Commit the failing tests**

```bash
git add apps/web/src/app/page.test.tsx apps/web/src/app/dashboard/guest-dashboard.test.tsx
git commit -m "test: define F3 landing and guest behavior"
```

### Task 2: Implement the public landing page

**Files:**
- Modify: `apps/web/src/app/page.tsx`
- Modify: `apps/web/src/app/layout.tsx` if metadata needs the landing title/description
- Modify: `apps/web/src/components/header.tsx` to avoid the starter app header on the landing route
- Test: `apps/web/src/app/page.test.tsx`

**Interfaces:**
- Consumes: `Wordmark`, `Link`, existing CSS tokens, and `PaperGrain` from the root layout.
- Produces: a public `Home` component with guest links targeting `/dashboard?guest=1` and creator links targeting `/signup` and `/login`.

- [ ] **Step 1: Replace the starter health-check test target with the handoff structure**

Implement the landing using semantic `<nav>`, `<main id="main-content">`, `<section>`, `<ol>`, and `<footer>`. Use `next/link` for navigation. Build the decorative race card with static sample values from the handoff: 45%, 5 of 11, and relative pack widths 60%, 40%, and 20%; wrap the entire art region in `aria-hidden="true"`. Keep the two guest CTAs as links, not buttons.

Use the existing token classes or CSS custom properties for these exact values: `#FAF2E3`, `#FFFBF2`, `#F0E3C9`, `#38261A`, `#77614C`, `#E2542C`, `#B93E1E`, `#1F7367`, `#CBE2D8`, `#F3C64F`, `#E3D3B8`; 72.5rem max width; 4.75rem nav; 22px card radius; 2.5px cocoa borders; 56px primary CTAs.

Add a visually hidden skip link before the navigation. Use `text-wrap: pretty`, tabular numerals on vote values, and a mobile media query that changes the hero and three-card grid to one column and reduces page gutters to 20px. Keep the tangerine fill only on the primary hero guest link; the repeated guest CTA is cocoa-filled as specified.

- [ ] **Step 2: Run the landing test and verify it passes**

Run: `pnpm --filter web test -- page.test.tsx`

Expected: PASS with the required heading, links, and no fabricated social proof.

- [ ] **Step 3: Run type checking for the landing changes**

Run: `pnpm --filter web check-types`

Expected: PASS with no new TypeScript errors.

- [ ] **Step 4: Commit the landing implementation**

```bash
git add apps/web/src/app/page.tsx apps/web/src/app/layout.tsx apps/web/src/components/header.tsx
git commit -m "feat: build F3 landing page"
```

### Task 3: Implement the read-only guest dashboard entry

**Files:**
- Create: `apps/web/src/app/dashboard/guest-dashboard.tsx`
- Modify: `apps/web/src/app/dashboard/page.tsx`
- Test: `apps/web/src/app/dashboard/guest-dashboard.test.tsx`
- Modify: `apps/web/src/app/dashboard/page.test.tsx` or create it

**Interfaces:**
- Consumes: the existing `data/sample-polls.json` fixture and its seeded Morgan poll records.
- Produces: `GuestDashboard(): JSX.Element`, a presentation-only component with no authenticated queries or management actions.

- [ ] **Step 1: Implement the guest presentation from the checked-in sample fixture**

Import the existing JSON fixture into `guest-dashboard.tsx`, derive each poll's vote count from its votes, and render the sample dashboard with Morgan's name, open/settled poll distinction, titles, vote totals, closing/status labels, and pending suggestion count. Render links only for harmless exploration such as returning home; do not render `New poll`, `End voting`, moderation, or creator-only controls. Include a visible “Guest sample” label so the read-only boundary is clear.

Use the existing dashboard visual language from the shared tokens and keep this component limited to the F3 entry state. Do not add new API procedures or alter database seed behavior.

- [ ] **Step 2: Update the dashboard page to branch only on the explicit guest query**

Use the Next.js 16 App Router page signature `searchParams: Promise<{ guest?: string }>` and await it. When `guest === "1"`, return `<GuestDashboard />` before calling `auth.api.getSession`. Otherwise retain the current session lookup and `/login` redirect exactly as the creator path.

- [ ] **Step 3: Run the guest component test and verify it passes**

Run: `pnpm --filter web test -- guest-dashboard.test.tsx`

Expected: PASS with seeded poll content and no creator controls.

- [ ] **Step 4: Add a protected-route regression test**

Mock `next/headers`, `next/navigation.redirect`, and `../../services.auth.api.getSession` to assert that a request without `guest=1` and without a session redirects to `/login`, while a request with `{ guest: "1" }` renders guest content without invoking the session lookup.

- [ ] **Step 5: Run the dashboard tests and type check**

Run: `pnpm --filter web test -- dashboard`

Expected: PASS for guest and protected paths.

Run: `pnpm --filter web check-types`

Expected: PASS.

- [ ] **Step 6: Commit guest mode**

```bash
git add apps/web/src/app/dashboard/page.tsx apps/web/src/app/dashboard/guest-dashboard.tsx apps/web/src/app/dashboard/guest-dashboard.test.tsx apps/web/src/app/dashboard/page.test.tsx
git commit -m "feat: add read-only guest dashboard"
```

### Task 4: Record the completed slice

**Files:**
- Modify: `docs/FEATURES.md:36-42`
- Modify: `README.md`

**Interfaces:**
- Consumes: verified F3 implementation and browser results.
- Produces: board status moved from F3 to F4 and a concise product/design decision record.

- [ ] **Step 1: Update the board**

Change F3 to `- [x]` and update its note to describe the public landing and read-only Morgan guest dashboard. Change the top lines to `Now: **F4 Dashboard**` and `Next: F5 Create and share` while leaving all later slices unchanged.

- [ ] **Step 2: Add the README decision note**

Add a short section stating that guest entry uses `/dashboard?guest=1` to keep the public demo explicit and isolated from the authenticated creator dashboard; the demo is read-only and reuses the seeded sample fixture so visitors can inspect real poll states without creating an account.

- [ ] **Step 3: Commit the board and documentation update**

```bash
git add docs/FEATURES.md README.md
git commit -m "docs: mark F3 landing and guest complete"
```

### Task 5: Verify the slice in the browser and clean the diff

**Files:**
- No intended source changes; only fix issues found by verification.

- [ ] **Step 1: Run the complete web checks**

Run: `pnpm --filter web test`

Expected: PASS.

Run: `pnpm --filter web check-types`

Expected: PASS.

Run: `pnpm --filter web build`

Expected: PASS.

- [ ] **Step 2: Start the development server**

Run: `pnpm --filter web dev:bare`

Expected: Next.js starts on port 3001 without compilation errors.

- [ ] **Step 3: Browser-check landing and guest flow**

Open `http://localhost:3001/` and verify the landing heading, hero layout, one tangerine CTA, desktop navigation, three cards, guest block, footer, and keyboard focus. Resize to a narrow viewport and verify the hero/grid stack without horizontal scrolling.

Open `http://localhost:3001/dashboard?guest=1` and verify Morgan's seeded dashboard renders without a login wall or creator actions. Open `http://localhost:3001/dashboard` in a logged-out browser context and verify it still redirects to `/login`.

- [ ] **Step 4: Run deslop on the branch diff**

Use the `deslop` skill to remove unnecessary comments, abstractions, and generated-looking code without changing the approved design or behavior.

- [ ] **Step 5: Run verification-before-completion**

Use the `verification-before-completion` skill and record only checks that actually pass. Review `git diff main...HEAD` to confirm the branch contains F3 landing/guest work plus the required board and README updates, and no F4 implementation.

- [ ] **Step 6: Commit any verification fixes**

```bash
git add apps/web/src/app apps/web/src/components docs/FEATURES.md README.md
git commit -m "fix: address F3 verification findings"
```
