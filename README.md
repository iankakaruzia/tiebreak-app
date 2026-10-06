# tiebreak-app

This project was created with [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack), a modern TypeScript stack that combines Next.js, Self, TRPC, and more.

## Features

- **TypeScript** - For type safety and improved developer experience
- **Next.js** - Full-stack React framework
- **TailwindCSS** - Utility-first CSS for rapid UI development
- **Shared UI package** - shadcn/ui primitives live in `packages/ui`
- **tRPC** - End-to-end type-safe APIs
- **Drizzle** - TypeScript-first ORM
- **PostgreSQL** - Database engine
- **Authentication** - Better-Auth
- **Biome** - Linting and formatting
- **Turborepo** - Optimized monorepo build system

## Authentication and Access

Tiebreak uses Google OAuth only for creators, with sessions that persist through Better Auth. The `/dashboard` is creator-only. Public shared vote and result URLs use an unguessable poll link as access control rather than requiring voter accounts. Voters use a poll-scoped localStorage token instead of an account.

### Guest sample dashboard

Landing-page guest entry uses `/dashboard?guest=1` to keep the public demo explicit and isolated from the authenticated creator dashboard. It renders Morgan's seeded sample fixture in read-only mode so visitors can inspect real poll states without creating an account.

### Dashboard design decisions

The creator dashboard has two intentional modes. A first-run creator sees `Call it for the crew.` with one `New poll` action; the blank ghost cards teach the shape of a poll without inventing titles, counts, or fake activity. There is no secondary example path because the first shared link is the product's success moment.

Once polls exist, the dashboard becomes triage: database-owned polls are grouped into featured, still-open, and settled sections. The open poll closing soonest is featured, pending suggestion counts stay visible on the cards, and settled cards use a quieter surface and outline. The guest dashboard remains the seeded, read-only Morgan sample rather than sharing creator data.

### Create and share

The protected `/polls/new` flow keeps the creator's draft in the form until the server creates the poll. The create mutation builds an opaque UUID and uses the request origin to persist the real share URL as `/p/<id>`; the mock `tiebreak.test` URLs remain display-only fixture data. A successful create replaces the form in place with the share state, which renders the returned title, full URL, closing note, and `Back to dashboard` action. The URL bar is visually truncated, but `Copy link` writes the full returned URL to the clipboard and announces `Link copied` through `role="status"` only after a successful write.

### Suggest and moderate

A voter opens "Suggest something else" under the ballot. The dialog asks for the idea and a name, and sends the voter's avatar and poll-scoped token with it. The server caps the idea at 80 characters and the name at 60. A suggestion is an option row in `pending` status. It is invisible on the public ballot and cannot receive votes until the creator approves it.

Each voter can have one pending suggestion per poll. A partial unique index on `(poll_id, suggested_by_token)` where the status is `pending` enforces that in the database, so several friends can each pitch an idea but one person cannot flood the creator. After sending, the voter sees `Your suggestion "X" is waiting on Morgan.` in place of the button, including after a reload.

Only the poll's owner can moderate. The owner's page is `/polls/<id>`, reached from the dashboard. It shows the live race with "Suggested by X" credit, plus one bubble per pending suggestion. Anyone else who requests that poll gets a not-found response.

**Add it** moves the suggestion onto the ballot. It appears at `0 votes` with its suggester's credit, and the page announces `Just order salads added to the ballot with 0 votes`. Approval admits an option. It does not endorse it.

**Not this time** declines at once on the server, then leaves a receipt in the bubble's place with an **Undo** button. The receipt stays until the creator leaves the page or declines another suggestion. It is an inline receipt and not a toast because a toast is a timed control that keyboard and screen reader users can miss. The receipt takes focus, so Undo is the next Tab stop.

Focus never falls to the page body when a bubble disappears. After an approval it moves to the next pending bubble, or to "The race" heading above the other options when none remain. After a decline it moves to the receipt, and after Undo to the restored bubble. One `role="status"` line reports every outcome.

The Neon HTTP driver has no interactive transactions, so every suggestion write is a single guarded statement in `packages/db/src/suggestions.ts`. The insert checks that the poll is open, that suggestions are on, and that the label is not already on the ballot. A status change only applies to a row still in the expected status. Two racing rulings on one suggestion cannot both win, and repeating a ruling that already happened is a no-op. The label check is not race-proof: two voters who send the same new label at the same instant can both land as pending, and the creator sees both.

The fixture polls have no owner by default, so nobody can moderate them. To try moderation on Morgan's `pizza-night`, sign in with Google once, then seed with your account as the owner:

```bash
SEED_CREATOR_EMAIL=you@example.com pnpm --filter @tiebreak-app/db db:seed
```

### Live race

The creator's page and the voter's page show the same race, built from the same vote rows on every read. No count is stored.

- **The leader gets a tally, not a bar.** One tick per voter, lit for each voter behind the leader. Eleven voters with five lit reads as a close race. A full-width bar would read as a landslide.
- **The other options get bars relative to the leader.** Three votes against a five-vote leader draws 60%. The bar answers "how far behind?" and the text answers "how many?".
- **A percentage never appears without its count.** "45%" sits beside "5 of 11 votes". Percentages are whole numbers.
- **Ties are said in words.** A tie for the lead becomes one card reading "Tied for the lead" that lists every tied option in ballot order, with "Tied at 4 votes each". Options tied further down say "Tied with Heat". Sorting never picks a winner.
- **No votes means no leader.** The card reads "No votes yet" and asks the creator to share the link.

Both pages poll their own query every 5 seconds while the poll is open and the tab is visible. Polling never moves focus or scroll. When options change rank, the rows slide to their new places, and bars ease to their new width. Both are off under `prefers-reduced-motion`.

Each page has one polite live region for the race. It is a visually hidden sentence such as "Detroit-style from Emmy's leads with 5 of 11 votes, ahead by 2." It says nothing on load, speaks only when that sentence changes, and speaks at most once every 20 seconds, so a busy poll cannot flood a screen reader. The visible scoreline is not a live region, which lets it stay current while announcements are throttled.

### Close and reveal

F9 keeps settlement authoritative without adding a scheduler. Reads evaluate an expired UTC deadline and atomically settle the poll on demand; the creator can also end voting immediately. Votes and suggestions remain rejected after the close. A settled poll can be reopened only by its creator, after an explicit confirmation and a new future closing datetime defaulted to 24 hours from now. The selected local datetime is stored as UTC.

The reveal was designed from the tie outward. Tied options receive identical butter cards with a plain `TIED` treatment; there is no crown, trophy, or tangerine winner card. A clear winner receives the single tangerine winner card. Attribution is withheld in every open response and appears on the settled screen for every option as named voter chips. A viewer who did not vote sees the neutral note `You didn’t vote this time`. The authored reveal treatment is reserved for the first settle visit; repeat visits and reduced-motion users retain the same information through static copy, color, and hierarchy.

`Copy result` and `Copy link` have different contracts. A winner result copies:

```text
{pollTitle} → {winnerName} wins with {winnerVotes} of {totalVotes} votes. {voteUrl}
```

A tie result copies:

```text
{pollTitle} → Tied at {tieVotes} votes each: {optionNames}, out of {totalVotes} votes. {voteUrl}
```

`Copy link` copies only `{voteUrl}`. The actions announce `Result copied` and `Link copied` separately through a status region.

### Hardening and edge states

The public poll route keeps missing-poll handling in the client query boundary:
the API's `NOT_FOUND` result renders the screen-14 404 without authentication,
raw error text, tangerine, or the butter heading offset. The global retry toast
is suppressed for that expected state while unexpected query failures retain
their retry action. A settled link always uses the shared reveal for latecomers,
with `You didn’t vote this time` and no ballot. Vote, dashboard, reveal, and
404 layouts were verified at 320px with no horizontal scrolling.

#### The voter's side (design challenge 1)

The stance is Social Race. Once a voter has voted, they see the same honest race as the creator. Who backed what stays on the server until the poll settles.

The server enforces this. `getVotePage` returns the race only when the caller's voter token already has a vote, so someone who has not voted gets no counts to be swayed by. The response never carries another voter's name, avatar or token. The creator's page shows who has voted, as faces and a count, and never who voted for what.

Seeing the race may sway people who vote later. That is intended. The group chat is already talking about the vote, and hiding the counts from people who have voted would only send them back to the chat to ask.

The three states share one URL, and each makes clear whether the voter can still act:

1. **Just voted.** A teal strip reads "Vote counted, Sam" and "You picked Pepperoni from Slice House", and takes focus. The race follows, with a "Your vote" chip on the voter's own row. The confirmation uses the voter's name once and adds no animation.
2. **Back while voting is open.** The strip reads "You backed Pepperoni from Slice House" and "Votes are final. The race is still on." There is no ballot. The tab title becomes "You voted · {poll title}", so a screen reader user hears why the ballot is missing. The return visit is recognized by the voter token stored in that browser.
3. **Latecomer, after the close.** The decision is a result, not an apology: a "Voting closed" header, no ballot, the settled race with attribution, and the neutral note `You didn’t vote this time`.

The voter's page has "Copy link · nudge the stragglers" and "Suggest something else". It has no creator controls.

#### The tally past 20 voters

Per-voter ticks stop being readable once they get thin. Up to 20 voters the leader gets ticks. From 21 the tick row becomes one meter: butter fills the leader's share of all voters, and tangerine-deep fills the rest. It is the same picture at a coarser grain. It is measured against the total, so 9 of 24 fills 38% and still does not look like a landslide. The other options keep their leader-relative bars, and every percentage keeps its count.

The threshold is `TICK_LIMIT` in `packages/api/src/race.ts`. Votes are final, so the voter count only rises and the switch happens once. It never flips back and forth during a poll.

## Getting Started

First, install the dependencies:

```bash
pnpm install
```

## Database Setup

This project uses PostgreSQL with Drizzle ORM.

1. Make sure you have a PostgreSQL database set up.
2. Update your `apps/web/.env` file with your PostgreSQL connection details.

3. Apply migrations to your database:

```bash
pnpm run db:migrate
pnpm --filter @tiebreak-app/db db:seed
```

The seed is rerunnable and replaces only the five reserved fixture poll ids (`pizza-night`, `friday-film-club`, `meal-out`, `lake-weekend`, and `birthday-brunch`); creator-created polls must use other ids and are not deleted.

Then, run the development server:

```bash
pnpm run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser to see the fullstack application.

### Poll data model

Polls move from `open` to `settled` when their UTC closing time passes or the creator ends voting; a later reopen explicitly returns a poll to `open` with a new deadline. Suggestions are options with `pending`, `approved`, or `declined` status. Votes are final rows, and result counts are derived from those rows rather than stored separately.

The casual voter token is stored in localStorage per poll, preventing duplicate submissions across refreshes and retries without requiring voter accounts. In this F6 single-choice flow, the API serializes and rejects a second submission for the same poll-scoped token; the database unique index guards duplicate `(poll, option, token)` rows while still permitting multiple options for future multi-choice polls. A determined voter can still use another browser. Poll IDs are opaque and unguessable, so the public link is the access-control boundary. Open-poll APIs must return counts without voter attribution; attribution is available only after settlement. The sample seed shifts its UTC timestamps relative to the current time and stores avatars as `{ seed, tint }`.

## UI Customization

React web apps in this stack share shadcn/ui primitives through `packages/ui`.

- Change design tokens and global styles in `packages/ui/src/styles/globals.css`
- Update shared primitives in `packages/ui/src/components/*`
- Adjust shadcn aliases or style config in `packages/ui/components.json` and `apps/web/components.json`

### Add more shared components

Run this from the project root to add more primitives to the shared UI package:

```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

Import shared components like this:

```tsx
import { Button } from "@tiebreak-app/ui/components/button";
```

Tiebreak's shared visual contract is owned by `packages/ui/src/styles/globals.css` and the primitives beside it. The cream tabletop, cocoa outlines, Gabarito/Karla pairing, inset-only button press, and 3px teal focus ring are intentional handoff values rather than shadcn defaults. Tangerine is reserved for one semantic object per screen; later feature slices choose that object.

### Add app-specific blocks

If you want to add app-specific blocks instead of shared primitives, run the shadcn CLI from `apps/web`.

## Environment Configuration

Each app owns its environment schema in `.env.schema`. Varlock generates `src/env.ts` during installation; run `pnpm run env:generate` after changing a schema. Commit schemas, and keep secrets in ignored env files or your deployment platform.

Import the generated `ENV` accessor in application code. Shared database and auth packages receive configuration or initialized clients from the application. See [Varlock's monorepo guide](https://varlock.dev/guides/monorepos/).

Bun's automatic env loading is disabled in `bunfig.toml`; the framework integration or server bootstrap loads Varlock. Node deployments must include Varlock and its dependencies alongside the app schema.

## Deployment

### Alchemy

- Target: Axiom observability
- Configure provider accounts: `cd packages/infra && pnpm exec alchemy profile edit`
- Dev: pnpm run dev
- Deploy: pnpm run deploy
- Destroy: pnpm run destroy

`alchemy profile edit` stores the selected Axiom, Cloudflare, Neon, PlanetScale, and/or Prisma provider profiles under `~/.alchemy`; no provider-specific setup command is required by this scaffold.

Deploys are staged and default to a personal `dev_<username>` stage. For production, run the deploy with an explicit stage from `packages/infra`:

```bash
cd packages/infra && pnpm exec alchemy deploy --stage production
```

Alchemy creates a stage-specific Axiom dataset and a least-privilege ingest token. `dev` injects the credentials into the observed apps without writing the token to an env file.

## Git Hooks and Formatting

- Run checks: `pnpm run check`

## Project Structure

```
tiebreak-app/
├── apps/
│   └── web/         # Fullstack application (Next.js)
├── packages/
│   ├── ui/          # Shared shadcn/ui components and styles
│   ├── api/         # API layer / business logic
│   ├── auth/        # Authentication configuration & logic
│   └── db/          # Database schema & queries
```

## Available Scripts

- `pnpm run dev`: Start all applications in development mode
- `pnpm run build`: Build all applications
- `pnpm run check-types`: Check TypeScript types across all apps
- `pnpm run db:push`: Push schema changes to database
- `pnpm run db:generate`: Generate database client/types
- `pnpm run db:migrate`: Run database migrations
- `pnpm run db:studio`: Open database studio UI
- `pnpm run check`: Run Biome formatting and linting
