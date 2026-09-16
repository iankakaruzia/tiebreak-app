# F2 Schema and Seed Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the Drizzle/Postgres schema and rerunnable sample-data seed for Tiebreak's polls, options, and votes.

**Architecture:** Keep the existing `@tiebreak-app/db` package as the database boundary. Define three poll-domain tables alongside Better Auth's tables, normalize the fixture into typed insert rows with one shared timestamp offset, and execute the seed through the existing Neon HTTP client. Keep fixture normalization pure so its edge cases are testable without a database.

**Tech Stack:** TypeScript, Drizzle ORM 0.45, Drizzle Kit 0.31, PostgreSQL/Neon HTTP, Vitest 4, pnpm workspace.

**Spec:** `docs/superpowers/specs/2026-09-15-f2-schema-and-seed-design.md`

## Global Constraints

- Use only the F2 slice; do not add UI, API routes, or the next slice.
- Preserve the sample fixture shape and derive counts from `votes`; add no denormalized vote-count columns.
- Store closing and cast times as UTC timestamps and preserve fixture intervals with one shared offset.
- Store avatars as `{ seed, tint }`, never rendered image URLs.
- Enforce `(pollId, optionId, voterToken)` uniqueness in the database; later vote-write logic validates one submission and `maxChoices` atomically.
- Keep open-poll attribution unavailable to later API consumers by storing vote rows without exposing them here.
- Follow the existing Better Auth Google-only setup; do not add email/password.
- Use ASCII source text and existing Drizzle/TypeScript conventions.

---

### Task 1: Add the poll-domain schema

**Files:**
- Create: `packages/db/src/schema/polls.ts`
- Modify: `packages/db/src/schema/index.ts`
- Test: `packages/db/src/polls-schema.test.ts`

**Interfaces:**
- Produces exported Drizzle tables `polls`, `options`, and `votes`, relations, avatar type, and inferred insert/select types for the seed and later API slices.

- [ ] **Step 1: Write the failing schema contract test**

Create a Vitest test that imports the three tables and verifies their table names, required columns, enum-backed fields, and the unique voter-token index through the table metadata. The test should assert that no column named `voteCount` exists and that `votes` includes `pollId`, `optionId`, `voterToken`, `voterName`, `voterAvatar`, and `castAt`.

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `pnpm --filter @tiebreak-app/db test -- src/polls-schema.test.ts`

Expected: FAIL because `packages/db/src/schema/polls.ts` and its exports do not exist.

- [ ] **Step 3: Define the schema**

Use `pgEnum` for poll status (`open`, `settled`), poll type (`single`, `multi`), option source (`creator`, `suggestion`), and suggestion status (`pending`, `approved`, `declined`). Use text primary keys so fixture ids remain stable. Store avatars in `jsonb(...).$type<Avatar>()`, use timezone-aware `timestamp(..., { withTimezone: true, mode: "date" })`, reference `user.id` optionally for seeded guest ownership, and store Morgan's display identity on the poll for the read-only guest dataset. Add `onDelete: "cascade"` from polls to options/votes and a unique index on `(pollId, optionId, voterToken)`.

Define relations for `polls -> options/votes`, `options -> poll/votes`, and `votes -> poll/option`. Export `$inferInsert` and `$inferSelect` types.

- [ ] **Step 4: Run the focused test and typecheck**

Run: `pnpm --filter @tiebreak-app/db test -- src/polls-schema.test.ts`

Expected: PASS.

Run: `pnpm --filter @tiebreak-app/db check-types`

Expected: PASS.

- [ ] **Step 5: Commit the schema**

Run:

```bash
git add packages/db/src/schema/polls.ts packages/db/src/schema/index.ts packages/db/src/polls-schema.test.ts
git commit -m "feat: add poll schema"
```

### Task 2: Normalize the fixture into seed rows

**Files:**
- Create: `packages/db/src/seed-data.ts`
- Create: `packages/db/src/seed-data.test.ts`

**Interfaces:**
- Consumes: imported `data/sample-polls.json` and an optional `now: Date`.
- Produces: `buildSeedRows(now)` returning `{ polls, options, votes }` insert arrays with stable fixture ids and shifted `Date` values.

- [ ] **Step 1: Write failing normalization tests**

Test `buildSeedRows(new Date("2026-09-17T15:00:00Z"))` for:

```ts
expect(rows.polls).toHaveLength(5);
expect(rows.options).toHaveLength(17);
expect(rows.votes).toHaveLength(32);
expect(rows.polls.find((poll) => poll.id === "pizza-night")?.closesAt)
  .toEqual(new Date("2026-09-17T18:00:00Z"));
expect(rows.polls.find((poll) => poll.id === "pizza-night")?.creatorName)
  .toBe("Morgan");
expect(rows.options.find((option) => option.id === "salads")?.suggestionStatus)
  .toBe("pending");
expect(rows.votes.some((vote) => vote.optionId === "salads")).toBe(false);
```

Also assert the shifted `createdAt`, `closesAt`, `settledAt`, and `castAt` preserve the same delta from the fixture anchor, and assert that brunch remains `multi` with `maxChoices: 2` and zero votes.

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `pnpm --filter @tiebreak-app/db test -- src/seed-data.test.ts`

Expected: FAIL because `buildSeedRows` does not exist.

- [ ] **Step 3: Implement typed fixture normalization**

Import the JSON fixture with the package TypeScript settings, define the narrow fixture types needed for its existing shape, and implement `buildSeedRows(now = new Date())`:

```ts
const fixtureNow = new Date("2026-09-17T15:00:00Z");
const shift = now.getTime() - fixtureNow.getTime();
const shifted = (value: string | null) =>
  value === null ? null : new Date(new Date(value).getTime() + shift);
```

Emit one poll row per fixture poll, one option row per option with `displayOrder`, and one vote row per vote. Copy avatar objects by value, preserve null settlement times, and never emit a vote for a pending option. Use the fixture poll id in every child `pollId` column.

- [ ] **Step 4: Run tests and typecheck**

Run: `pnpm --filter @tiebreak-app/db test -- src/seed-data.test.ts`

Expected: PASS.

Run: `pnpm --filter @tiebreak-app/db check-types`

Expected: PASS.

- [ ] **Step 5: Commit normalization**

Run:

```bash
git add packages/db/src/seed-data.ts packages/db/src/seed-data.test.ts
git commit -m "feat: normalize sample polls for seeding"
```

### Task 3: Add migration and rerunnable seed command

**Files:**
- Create: `packages/db/src/seed.ts`
- Modify: `packages/db/package.json`
- Create: generated files under `packages/db/src/migrations/`

**Interfaces:**
- Consumes: `createDb`, `buildSeedRows`, and `DATABASE_URL` loaded through the existing Varlock setup.
- Produces: `pnpm --filter @tiebreak-app/db db:seed`, which clears existing polls and inserts the complete fixture.

- [ ] **Step 1: Add the seed entrypoint and script**

Implement `seed()` to create the existing Neon HTTP Drizzle client, delete all rows from `polls` (cascades remove options and votes), build rows using the current time, and insert polls, options, and votes in dependency order. Use Drizzle's Neon batch API for the clear-and-insert statements and exit with a nonzero status on failure. Do not alter Better Auth tables.

Add:

```json
"db:seed": "bun src/seed.ts"
```

to `packages/db/package.json`, and add Vitest as a package-local dev dependency if it is not already available through the workspace package's own manifest.

- [ ] **Step 2: Generate the migration**

Run: `pnpm run db:generate`

Expected: Drizzle Kit creates a migration containing the four poll enums, `polls`, `options`, `votes`, indexes, foreign keys, and cascade behavior without modifying the existing auth tables unexpectedly.

- [ ] **Step 3: Apply the migration**

Run: `pnpm run db:migrate`

Expected: the migration applies successfully against `DATABASE_URL`.

- [ ] **Step 4: Run the seed**

Run: `pnpm --filter @tiebreak-app/db db:seed`

Expected: the command exits successfully and inserts five polls, 17 options, and 32 votes.

- [ ] **Step 5: Commit database setup**

Run:

```bash
git add packages/db/package.json packages/db/src/seed.ts packages/db/src/migrations
git commit -m "feat: add poll schema migration and seed"
```

### Task 4: Verify seeded edge cases and document the slice

**Files:**
- Create: `packages/db/src/seed.integration.test.ts`
- Modify: `README.md`
- Modify: `docs/FEATURES.md`

**Interfaces:**
- Consumes: the migrated database and `db:seed` command.
- Produces: documented F2 behavior and board state ready for F3.

- [ ] **Step 1: Write the failing database verification**

After seeding, query through Drizzle and assert Morgan owns five polls and the vote total is 32; assert pizza has four approved ballot options plus one pending option with no votes, film has the 2/2 second-place tie, meal-out settled early, lake-weekend settled exactly at its deadline, and birthday-brunch is open, multi-choice with `maxChoices = 2`, and has zero votes.

- [ ] **Step 2: Run the verification**

Run: `pnpm --filter @tiebreak-app/db test -- src/seed.integration.test.ts`

Expected: PASS against the migrated and seeded PostgreSQL database. The test must fail clearly when `DATABASE_URL` is unavailable; do not skip the database verification.

- [ ] **Step 3: Update the README**

Add a short F2 section documenting the `open -> settled -> reopened` lifecycle boundary, deadline evaluation on read, UTC storage, attribution withheld from open-poll APIs, and the casual voter-token trade-off: unique per poll/option/token prevents duplicate selections while later vote-write logic enforces one submission and `maxChoices`; another browser remains possible.

- [ ] **Step 4: Update the board**

Change `docs/FEATURES.md` so F2 is checked and `Now` moves from `F2 Schema and seed` to `F3 Landing and guest`. Do not alter any other slice status.

- [ ] **Step 5: Run full checks and commit documentation**

Run: `pnpm run check-types`

Expected: PASS across the workspace.

Run: `pnpm run check`

Expected: PASS with only intended formatting changes.

Run:

```bash
git add README.md docs/FEATURES.md packages/db/src/seed.integration.test.ts
git commit -m "docs: mark F2 schema and seed complete"
```

## Final Verification

Run the complete migration-and-seed sequence from a clean database state:

```bash
pnpm run db:generate
pnpm run db:migrate
pnpm --filter @tiebreak-app/db db:seed
pnpm --filter @tiebreak-app/db test
pnpm run check-types
pnpm run check
```

Expected: migration succeeds, seed is rerunnable, all F2 tests pass, and no later slice is implemented.
