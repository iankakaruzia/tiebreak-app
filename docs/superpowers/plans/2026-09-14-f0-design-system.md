# F0 Design System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Establish Tiebreak's shared visual system and accessible UI primitive defaults in `packages/ui`.

**Architecture:** Keep the starter token names as the public CSS contract in `globals.css`. Expose the same values through Tailwind v4 `@theme inline`, then consume them from the existing primitives. Add only two focused components, `Wordmark` and `PaperGrain`, so later screens do not duplicate branding or the decorative overlay.

**Tech Stack:** Next.js 16, React, Tailwind CSS v4, shadcn CLI, Base UI, TypeScript, Biome.

**Spec:** `docs/superpowers/specs/2026-09-14-f0-design-system-design.md`

## Global Constraints

- Use the handoff values over shadcn defaults.
- Use Gabarito for display text and Karla for body/UI text.
- Use cocoa outlines and no drop shadows.
- Keep exactly one tangerine object per screen as a semantic application convention.
- Use a 3px teal focus ring with 2px offset on every interactive control.
- Hide paper grain under forced colors and print.
- Do not add screens, auth, email/password, dark mode, or `support.js`.
- Leave the pre-existing untracked `docs/opencode-slice-prompts.md` untouched.

---

### Task 1: Establish the token layer

**Files:**
- Modify: `packages/ui/src/styles/globals.css`

**Steps:**

- [ ] Replace neutral shadcn root values with the Tiebreak light palette from `starter/tokens.css` and the handoff.
- [ ] Add typography, line-height, font-weight, spacing, radii, border, focus, layout, and press-shadow variables from the starter file.
- [ ] Add `@theme inline` mappings for colors, fonts, text sizes, weights, spacing, radii, containers, and press shadows. Use `@theme inline` for mappings that reference root variables, as required by Tailwind v4.
- [ ] Add base rules for the cream body surface, Karla body text, tabular numerals utility class, and butter headline registration utility class.
- [ ] Add a fixed `.paper-grain` overlay style using inline SVG turbulence, `pointer-events: none`, `z-index: 50`, `opacity: .04`, and `mix-blend-mode: multiply`.
- [ ] Add `@media (forced-colors: active)` and `@media print` rules that hide `.paper-grain`.
- [ ] Add a global `:focus-visible` rule for `button`, `a`, `input`, `textarea`, `select`, and `[tabindex]` using the tokenized teal ring.
- [ ] Run `pnpm --filter @tiebreak-app/ui check-types` and `pnpm --filter web build`.
- [ ] Commit with `git add packages/ui/src/styles/globals.css && git commit -m "feat: add tiebreak design tokens"`.

### Task 2: Align shared primitives

**Files:**
- Modify: `packages/ui/src/components/button.tsx`
- Modify: `packages/ui/src/components/card.tsx`
- Modify: `packages/ui/src/components/input.tsx`
- Modify: `packages/ui/src/components/textarea.tsx`
- Modify: `packages/ui/src/components/label.tsx`

**Steps:**

- [ ] Use the shadcn CLI in `packages/ui` only if a required primitive is missing; do not replace existing components unnecessarily.
- [ ] Update Button variants so default/primary actions use cocoa or tangerine-deep according to the existing variant API, outline actions use cream/card plus cocoa borders, and teal affirmative actions remain available without introducing a new provider API.
- [ ] Give filled buttons pill radii, handoff hit heights, Gabarito display weight, inset press shadows, and active `translate-y-[1.5px]` with the press shadow removed.
- [ ] Give Card the card surface, 2.5px cocoa outline, 22px radius, and handoff spacing without any external shadow.
- [ ] Give Input and Textarea card surfaces, cocoa-soft/faint borders appropriate to their state, pill/input radii from the handoff, Karla typography, and the shared focus ring.
- [ ] Give Label Karla bold field-label styling and preserve native label semantics.
- [ ] Run the UI type check and web build after the primitive changes.
- [ ] Commit with `git add packages/ui/src/components && git commit -m "feat: align ui primitives with tiebreak"`.

### Task 3: Add wordmark and grain primitives

**Files:**
- Create: `packages/ui/src/components/wordmark.tsx`
- Create: `packages/ui/src/components/paper-grain.tsx`
- Modify: `packages/ui/package.json`

**Interfaces:**
- `Wordmark`: `React.ComponentProps<"a"> & { href?: string }`, rendering an accessible link with the visible `Tiebreak` name and a cocoa mark.
- `PaperGrain`: `React.ComponentProps<"div">`, rendering a decorative fixed overlay with `aria-hidden="true"` and the `paper-grain` class.

**Steps:**

- [ ] Write the Wordmark component using an inline SVG mark with a cocoa ring and cream check, plus visible `Tiebreak` text in the display font. Keep the dot/mark cocoa so later screens can apply the one-tangerine rule explicitly.
- [ ] Write PaperGrain as a small client-independent component that returns the fixed SVG turbulence overlay and accepts `className` through `cn`.
- [ ] Export both components through the package's existing wildcard component export; do not add an index barrel.
- [ ] Run `pnpm --filter @tiebreak-app/ui check-types`.
- [ ] Commit with `git add packages/ui/src/components packages/ui/package.json && git commit -m "feat: add tiebreak wordmark and grain"`.

### Task 4: Update board and README

**Files:**
- Modify: `docs/FEATURES.md`
- Modify: `README.md`

**Steps:**

- [ ] Check F0 in `docs/FEATURES.md`.
- [ ] Move `Now` from F0 to `F1 Google auth`; leave all later slices unchecked and do not alter their text.
- [ ] Add a short README design-system note documenting token ownership in `packages/ui`, the one-tangerine convention, and that starter/handoff values override shadcn defaults.
- [ ] Run `git diff --check` and inspect the complete branch diff.
- [ ] Commit with `git add docs/FEATURES.md README.md && git commit -m "docs: mark f0 design system complete"`.

### Task 5: Final verification and delivery

**Files:**
- No new files; review the complete branch diff.

**Steps:**

- [ ] Run `pnpm --filter @tiebreak-app/ui check-types`.
- [ ] Run `pnpm --filter web build`.
- [ ] Run `git diff --check`.
- [ ] Audit the diff for no drop shadows, the 3px teal focus ring, forced-colors/print grain hiding, Gabarito/Karla declarations, and no accidental tangerine additions outside semantic tokens.
- [ ] Run deslop against the branch diff and remove unnecessary comments or abstractions.
- [ ] Request code review for the slice and address only F0 findings.
- [ ] Push with `git push -u origin slice/f0-design-system`.
- [ ] Open one PR with `gh pr create --title "F0: Design system"` and a body containing what landed, the spec/handoff files used, and the short test plan.
- [ ] Return the PR URL and stop without merging or beginning F1.
