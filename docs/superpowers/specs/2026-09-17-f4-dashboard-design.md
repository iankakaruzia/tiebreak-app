# F4 Dashboard Design

## Scope

Implement the creator dashboard slice only. The dashboard supports the empty first-run state and the populated triage state. It does not implement poll creation, sharing, voting, suggestion moderation, or live results.

The guest dashboard remains read-only and continues to use the seeded sample experience. Shared card and visual primitives may be reused where that keeps screen 05 consistent, but guest behavior is not expanded.

## Product Decisions

- The empty dashboard has one clear action: `New poll`.
- It does not include a secondary example link or fabricated poll data.
- The empty state uses the handoff copy `Call it for the crew.`, ghost poll-card illustration, three ordered steps, and a tangerine `New poll` CTA.
- The empty-state wordmark dot is cocoa so it does not compete with the CTA.
- The populated dashboard prioritizes triage: the open poll closing soonest is featured first.
- The featured poll uses the sole tangerine object on the populated screen for `CLOSING SOONEST`; its actions are `View live results` and `Copy link`.
- Pending suggestion counts appear on cards and are labeled `suggestion waiting`/`suggestions waiting`.
- Settled polls use cream-deep cards, quieter cocoa-faint outlines, a settled pill, and a result line.
- Copy always uses `Suggested by X` if suggestion attribution is surfaced; this slice only surfaces counts.
- `tiebreak.test` URLs are display-only and are not treated as live destinations.

## Architecture

The creator route remains protected by the existing server-side session check. The dashboard client component receives the authenticated session and queries a new protected dashboard procedure scoped to `ctx.session.user.id`.

The procedure returns a dashboard view model assembled from polls, options, and votes. Counts are derived from rows rather than persisted count fields:

- Vote counts exclude pending suggestion options.
- Pending suggestions count options with `source = suggestion` and `suggestionStatus = pending`.
- Open polls are sorted by `closesAt` ascending; the first is featured.
- Remaining open polls and settled polls retain their state-specific presentation.

The view model is rendered by a shared dashboard presentation component with separate empty and populated branches. The creator dashboard uses database data; the guest dashboard keeps its fixture data and can use the same presentational card helpers only if the types remain simple.

## Visual System

Use the existing package UI tokens and fonts. Recreate handoff screens 04 and 05 rather than porting prototype support code:

- Page max width is `72.5rem`; desktop dashboard content has 32px side padding.
- Handoff card radius is 22px with 2.5px borders.
- Focus treatment is the existing 3px teal ring with 2px offset.
- Empty layout is a two-column `1.05fr / 0.95fr` grid with a 64px gap, collapsing to one column on narrow screens.
- Populated open cards use cream/card surfaces and cocoa outlines; settled cards use cream-deep and cocoa-faint outlines.
- The populated screen has only one tangerine object: the closing-soonest pill.
- The empty screen has only one tangerine object: the filled `New poll` CTA.
- All touch controls are at least 44px high. The decorative empty illustration is hidden from assistive technology.

## Interaction and Accessibility

- `New poll` is a real link to `/polls/new` so the next slice can own the destination without inventing creation behavior here.
- Poll titles are links to the existing poll management/results destination only if a route already exists; otherwise the view-only controls remain non-actionable until the next slice establishes that route. No fake `href` values are introduced.
- `Copy link` is not implemented in F4 because its specified behavior belongs to F5. The populated featured action is presented as disabled or omitted until a real handler exists; the screen must not imply a working clipboard action.
- Empty and populated section headings use semantic headings and `aria-labelledby`.
- Status pills are text, not color-only indicators.
- The loading state uses layout-preserving skeletons rather than a spinner.
- Decorative grain and ghost cards are `aria-hidden`.
- Responsive layout works from 320px without horizontal scrolling.
- Keyboard focus remains visible with the teal focus ring and controls retain sufficient contrast.

## Testing

Add failing tests before implementation for:

- Protected creator dashboard rendering and empty/populated data branching.
- Dashboard query scoping to the authenticated creator.
- Vote and pending-suggestion count derivation, including zero-vote and settled fixtures.
- Closing-soonest ordering and settled/open grouping.
- Empty-state copy, single `New poll` action, and no fabricated poll content.
- Populated-state featured poll, suggestion count, and settled visual semantics.

Verify with the repository typecheck/test commands, then run a real browser pass against an empty creator dashboard and a populated dashboard. Respect `prefers-reduced-motion` and inspect keyboard focus at both viewport sizes.

## Out Of Scope

- Poll creation form and share step.
- Poll details, live results, voting, moderation, copy-to-clipboard behavior, and realtime updates.
- New authentication providers or email/password auth.
- Changes to later slices or unrelated UI.
