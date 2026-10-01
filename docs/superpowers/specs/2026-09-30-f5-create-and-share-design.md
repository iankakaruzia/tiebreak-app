# F5 Create and Share Design

**Goal:** Let an authenticated creator build a poll in under a minute and immediately get a real link to paste into a group chat.

## Scope

- Build the protected `/polls/new` create form and its in-page share state.
- Persist the poll and creator options through the existing Drizzle schema.
- Support 2-10 options, closing datetime, single vote or pick-up-to-N, and suggestions on/off.
- Copy the actual poll URL and announce successful copying through `role="status"`.
- Do not implement voting, suggestions moderation, results, or email/password authentication.

## Design

The page uses one client component for the draft form and share state, with a protected tRPC mutation as the only persistence boundary. The mutation validates the complete payload server-side and inserts the poll plus options in one transaction. The client keeps draft input local until creation succeeds, then renders the returned title, share URL, and closing note without a second route or persisted client draft.

The form follows screen 06: a 40rem centered column on the cream tabletop, cocoa outlines, Gabarito headings, Karla labels and fields, pill inputs, a dashed add-option action, teal selection states, and exactly one tangerine object: `Create poll` in the form and `Copy link` in the share state. Existing `packages/ui` primitives and tokens are reused rather than adding a competing component system.

## Behavior and Accessibility

- Title and every option have visible labels; title and options are required.
- The form rejects fewer than 2 or more than 10 options, blank or duplicate options, a past closing time, and an invalid multi-pick limit.
- Inline errors are associated with controls through `aria-describedby`, use plain language, and focus moves to the first invalid control.
- The pick mode is a real radio group. Suggestions is a real switch.
- Option removal is unavailable when only two options remain; each removal button has a specific accessible name.
- Successful creation replaces the form with the share state and preserves the actual URL returned by the server.
- The displayed URL is visually truncated, while `Copy link` writes the full URL to `navigator.clipboard`.
- Successful copy announces `Link copied` in a persistent `role="status"` region without moving focus. Clipboard failure leaves the status empty and does not claim success.
- The share state has a keyboard-accessible `Back to dashboard` action.

## Data Decisions

- The server uses the session user as creator and stores a stable creator avatar shape using the existing user name/image-compatible seed and teal tint.
- New poll IDs are opaque UUIDs. The share URL is built from the request origin as `/p/<id>`, never the mock `tiebreak.test` domain.
- Single mode stores `type: "single"` and `maxChoices: 1`. Pick-up-to-N stores `type: "multi"` and the selected limit.
- New polls are `open`, have no settlement timestamp, and contain only creator-sourced options in display order.

## Verification

- Unit tests cover mutation authorization, validation, transaction payload, and URL generation.
- Component tests cover form interactions, validation focus, create-to-share transition, truncated URL, and copy status.
- Run type checks, tests, Biome checks, and a browser pass through create, share, Copy link, and status announcement at desktop and narrow widths.
