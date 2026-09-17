# F3 Landing and Guest Design

## Scope

Implement the public landing page and the no-account guest entry into Morgan's seeded, read-only dashboard. This slice does not add dashboard management, voting, auth changes, or any F4 behavior.

## Route Flow

- `/` is a public landing page recreated from `Landing - 1280.dc.html`.
- The landing page's primary `Try as guest` links navigate to `/dashboard?guest=1`.
- `/dashboard?guest=1` renders the seeded Morgan dashboard without requiring a session and without exposing creator actions.
- Normal `/dashboard` remains protected and continues to redirect unauthenticated visitors to `/login`.
- Existing `/login` and `/signup` routes remain the clear creator paths from the landing navigation and hero.

## Visual Implementation

Use the existing Tiebreak tokens, fonts, `Wordmark`, and `PaperGrain`. Recreate the handoff's cream tabletop, cocoa outlines, soft slabs, pill controls, butter headline offset, and responsive two-column hero. The landing page has exactly one tangerine object: the hero `Try as guest` button. The decorative race card is hidden from assistive technology and contains no interactive behavior.

The page includes:

- Semantic navigation, skip link, main content, and footer.
- Hero copy and actions from the handoff.
- Decorative live-race card stack with honest sample counts.
- Three numbered “How it works” cards.
- Guest-mode callout with its cocoa repeat CTA.
- Footer product line and placeholder informational links.

Use responsive CSS so the hero and three-card section stack cleanly at narrow widths, with 44px minimum interactive targets and rem-based type and spacing.

## Guest Dashboard Boundary

The guest query flag is the smallest explicit route signal for this slice. The dashboard page checks the flag before session lookup. Guest mode renders a read-only seeded view and does not call private creator data. Creator mode keeps the existing session guard and private data behavior. The seeded view is intentionally limited to the entry experience; dashboard triage and management are F4.

## Accessibility

- Use `lang="en"`, a single `h1`, logical heading order, landmarks, and a skip link.
- Keep all links and buttons keyboard reachable with the existing 3px teal focus ring.
- Mark decorative card art, bars, ticks, and the wordmark mark as hidden where adjacent text supplies the meaning.
- Keep copy and status meaning in text rather than color alone.
- Respect reduced-motion and forced-colors behavior already established by the design system.

## Verification

- Unit/component tests cover landing copy, creator links, and both guest CTAs targeting the guest dashboard.
- Route behavior is checked for guest access and preserved unauthenticated redirect behavior.
- Run type checks and tests.
- Perform a browser pass at desktop and narrow mobile widths for landing and guest dashboard entry.
