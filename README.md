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

Only the poll's owner can moderate. The owner's page is `/polls/<id>`, reached from the dashboard. In this slice it lists the ballot with vote counts and "Suggested by X" credit, plus one bubble per pending suggestion. F8 adds the live race to the same route. Anyone else who requests that poll gets a not-found response.

**Add it** moves the suggestion onto the ballot. It appears at `0 votes` with its suggester's credit, and the page announces `Just order salads added to the ballot with 0 votes`. Approval admits an option. It does not endorse it.

**Not this time** declines at once on the server, then leaves a receipt in the bubble's place with an **Undo** button. The receipt stays until the creator leaves the page or declines another suggestion. It is an inline receipt and not a toast because a toast is a timed control that keyboard and screen reader users can miss. The receipt takes focus, so Undo is the next Tab stop.

Focus never falls to the page body when a bubble disappears. After an approval it moves to the next pending bubble, or to the "On the ballot" heading when none remain. After a decline it moves to the receipt, and after Undo to the restored bubble. One `role="status"` line reports every outcome.

The Neon HTTP driver has no interactive transactions, so every suggestion write is a single guarded statement in `packages/db/src/suggestions.ts`. The insert checks that the poll is open, that suggestions are on, and that the label is not already on the ballot. A status change only applies to a row still in the expected status. Two racing rulings on one suggestion cannot both win, and repeating a ruling that already happened is a no-op. The label check is not race-proof: two voters who send the same new label at the same instant can both land as pending, and the creator sees both.

The fixture polls have no owner by default, so nobody can moderate them. To try moderation on Morgan's `pizza-night`, sign in with Google once, then seed with your account as the owner:

```bash
SEED_CREATOR_EMAIL=you@example.com pnpm --filter @tiebreak-app/db db:seed
```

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
