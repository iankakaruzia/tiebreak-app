# F0 Design System

## Goal

Establish the shared Tiebreak visual contract in `packages/ui` without implementing a product screen.

## Scope

- Port the values from `starter/tokens.css` and the named handoff sections into the UI package.
- Make the existing shadcn/Base UI primitives use Tiebreak's visual language.
- Provide reusable wordmark and paper-grain primitives for later slices.
- Meet WCAG 2.2 AA requirements for focus, contrast-aware roles, forced colors, and print.

Out of scope: screens, routing, auth, database behavior, dark mode, avatars, icons beyond the wordmark mark, and `support.js`.

## Visual Contract

- The default surface is `#FAF2E3`; cards use `#FFFBF2`; text and outlines use cocoa `#38261A`.
- Gabarito is the display face and Karla is the body/UI face.
- Cards use a 22px slab radius and a 2.5px cocoa outline. Buttons, chips, badges, bars, avatars, and docks use the pill radius.
- Depth comes from flat color and inset button press lines only. Drop shadows are not part of the system.
- Tangerine is a semantic accent with one tangerine object per screen. The token layer documents the rule; it does not attempt to count arbitrary application markup.
- Teal is the system color for focus, selected/affirmative states, status, and bars. Butter is reserved for celebration and leader/winner emphasis.
- Filled buttons use an inset bottom line and move down 1.5px while active. Interactive elements retain a 3px teal focus ring with 2px offset.
- Headlines may use the butter registration offset; body and UI text may not.

## Components

`globals.css` owns all tokens, Tailwind v4 theme mappings, base typography, page surface, focus rules, grain CSS, and print/forced-colors rules.

`Wordmark` renders the Tiebreak wordmark and cocoa game-piece mark by default. It accepts a class name and keeps the mark decorative when an adjacent accessible name is present.

`PaperGrain` renders the fixed, pointer-transparent SVG turbulence overlay. It is hidden for forced colors and print, and it does not affect layout or interaction.

Existing `Button`, `Card`, `Input`, `Textarea`, and `Label` APIs remain intact. Their defaults are restyled to the Tiebreak contract; variants retain their current names so later slices do not need compatibility wrappers.

## Accessibility

- Every focusable control receives `outline: 3px solid var(--color-teal)` and `outline-offset: 2px` on `:focus-visible`.
- Disabled controls remain visibly disabled without using low-contrast text for normal content.
- The grain is decorative and unavailable to forced-colors and print users.
- Numeric token defaults include tabular numerals for later result views.
- No semantic meaning is represented by color alone; component states continue to expose their labels and native semantics.

## Verification

- UI package type checking must pass.
- The web package build must pass with the shared stylesheet imported.
- A source audit must confirm the token values, no drop-shadow declarations, the focus ring, and grain media rules.
- The F0 board transition is included in the same branch and PR.
