# F7 Suggest and Moderate Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a voter suggest an option from the vote page and let the poll's owner approve it onto the ballot at 0 votes or decline it with an undo.

**Architecture:** A suggestion is an `options` row whose `suggestionStatus` moves through one server-owned transition table. The app's driver (`drizzle-orm/neon-http`) has no interactive transactions, so each write is one guarded SQL statement in `packages/db/src/suggestions.ts`, tested against real Postgres. tRPC procedures in `packages/api/src/suggestions.ts` do validation, ownership and error mapping. The voter gets a suggest dialog on `/p/[pollId]`; the owner gets a new `/polls/[pollId]` shell that F8 later fills with the race.

**Tech Stack:** Next.js 16 App Router, React, tRPC, TanStack Query, Drizzle on Neon HTTP, Vitest, Testing Library, Base UI `Dialog` from `packages/ui`.

**Spec:** `docs/superpowers/specs/2026-10-02-f7-suggest-and-moderate-design.md`

## Global Constraints

- Implement only F7. No race, leader card, action dock, End voting, live polling, or post-vote suggest trigger.
- Copy is "Suggested by X". Never "write-in" or "user-submitted".
- Moderation is owner-only: `polls.creatorId` must equal the session user id. A non-owner gets `NOT_FOUND`.
- Pending suggestions never appear in `polls.getVotePage` options and never accept votes.
- Never call `db.transaction`. It throws on `neon-http`. Use one guarded statement per write.
- Handoff values win over shadcn defaults: 2.5px cocoa borders, 22px card radius, 26px sheet radius, pill buttons, 44px minimum targets, focus ring `focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2`.
- One tangerine object per screen. The vote page's is the cast CTA. The creator page has none in F7. "Add it" and "Send suggestion" are teal.
- WCAG 2.2 AA: real modal dialog, focus never dropped to `<body>`, both moderation outcomes announced through one `role="status"` region.
- No new dependencies. Google OAuth only.
- Read `apps/web/AGENTS.md` before touching Next.js files: check `node_modules/next/dist/docs/` for the page and params conventions rather than relying on memory.
- Commit on `slice/f7-suggest-and-moderate` after each task. Do not push until the slice is done.

## File Structure

| File | Responsibility |
|---|---|
| `packages/db/src/schema/polls.ts` (modify) | `suggestedByToken` column, partial unique index |
| `packages/db/src/migrations/0004_*.sql` (generated) | The migration |
| `packages/db/src/suggestions.ts` (create) | The two guarded write statements |
| `packages/db/src/suggestions.integration.test.ts` (create) | Proves the statements and the index on real Postgres |
| `packages/db/src/seed-data.ts`, `seed.ts` (modify) | Owner adoption via `SEED_CREATOR_EMAIL` |
| `packages/api/src/suggestions.ts` (create) | `suggest`, `getCreatorPoll`, `moderateSuggestion`, the transition table |
| `packages/api/src/suggestions.test.ts` (create) | Procedure decisions with the db module mocked |
| `packages/api/src/polls.ts` (modify) | Export `isUniqueViolation`, add `mySuggestion` to `getVotePage` |
| `packages/api/src/routers/index.ts` (modify) | Wire the three procedures |
| `apps/web/src/app/p/[pollId]/suggestion-entry.tsx` (create) | Trigger, waiting line, dialog, send mutation |
| `apps/web/src/app/p/[pollId]/vote-page.tsx` (modify) | Render `SuggestionEntry` under the ballot |
| `apps/web/src/app/polls/[pollId]/page.tsx` (create) | Session gate |
| `apps/web/src/app/polls/[pollId]/creator-poll.tsx` (create) | Ballot list, moderation flow, status line, focus |
| `apps/web/src/app/polls/[pollId]/pending-suggestion.tsx` (create) | The handoff bubble |
| `apps/web/src/app/dashboard/dashboard-view.tsx` (modify) | Links to `/polls/[id]` |

---

### Task 1: Token column and one-pending-per-voter index

**Files:**
- Modify: `packages/db/src/schema/polls.ts`
- Modify: `packages/db/src/polls-schema.test.ts`
- Create: `packages/db/src/migrations/0004_*.sql` (generated)

**Interfaces:**
- Produces: `options.suggestedByToken: string | null`; index `options_one_pending_per_voter_uidx`.

- [ ] **Step 1: Write the failing test.** Append inside `describe("poll schema")` in `packages/db/src/polls-schema.test.ts`:

```ts
  it("limits each voter to one pending suggestion per poll", () => {
    expect(getTableColumns(options)).toHaveProperty("suggestedByToken");

    const index = getTableConfig(options).indexes.find(
      (item) => item.config.name === "options_one_pending_per_voter_uidx",
    );
    expect(index?.config.unique).toBe(true);
    expect(index?.config.where).toBeDefined();
  });
```

- [ ] **Step 2: Run it and confirm it fails.**

Run: `pnpm --filter @tiebreak-app/db exec vitest run src/polls-schema.test.ts`
Expected: FAIL, `suggestedByToken` missing.

- [ ] **Step 3: Add the column and index.** In `packages/db/src/schema/polls.ts`, after `suggestedByAvatar`:

```ts
    suggestedByToken: text("suggested_by_token"),
```

and in the same table's constraint array, after `options_poll_id_id_uidx`:

```ts
    uniqueIndex("options_one_pending_per_voter_uidx")
      .on(table.pollId, table.suggestedByToken)
      .where(sql`suggestion_status = 'pending'`),
```

- [ ] **Step 4: Run the test.** Expected: PASS.

- [ ] **Step 5: Generate and apply the migration.**

Run: `pnpm db:generate` then `pnpm db:migrate`
Expected: a new `0004_*.sql` containing `ADD COLUMN "suggested_by_token" text` and `CREATE UNIQUE INDEX "options_one_pending_per_voter_uidx" ... WHERE suggestion_status = 'pending'`. Read the SQL before applying. It must contain nothing else.

- [ ] **Step 6: Commit.**

```bash
git add packages/db/src/schema/polls.ts packages/db/src/polls-schema.test.ts packages/db/src/migrations
git commit -m "feat: track suggester token with one pending per voter"
```

### Task 2: Guarded suggestion writes

**Files:**
- Create: `packages/db/src/suggestions.ts`
- Create: `packages/db/src/suggestions.integration.test.ts`

**Interfaces:**
- Consumes: `options.suggestedByToken` and the partial index from Task 1.
- Produces:

```ts
type SuggestionStatus = "pending" | "approved" | "declined";
insertPendingSuggestion(db: Database, suggestion: {
  id: string; pollId: string; label: string;
  suggestedByName: string; suggestedByAvatar: Avatar; suggestedByToken: string;
}): Promise<boolean>   // false when a guard refused the insert
transitionSuggestion(db: Database, transition: {
  pollId: string; optionId: string;
  from: SuggestionStatus; to: SuggestionStatus; requireOpenPoll: boolean;
}): Promise<boolean>   // false when the row was not in `from`
```

Both throw the Postgres unique violation (`code: "23505"`) when the partial index refuses a second pending row for one voter.

- [ ] **Step 1: Write the failing integration test.** Create `packages/db/src/suggestions.integration.test.ts`:

```ts
import "varlock/auto-load";

import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createDb } from "./index";
import { options, polls } from "./schema/polls";
import { insertPendingSuggestion, transitionSuggestion } from "./suggestions";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for the suggestions test");
}
const db = createDb({ DATABASE_URL: databaseUrl });
const pollId = "f7-suggestions-test";
const avatar = { seed: "Sam", tint: "f6e0a4" };

const suggestion = (id: string, label: string, token: string) => ({
  id: `${pollId}-${id}`,
  pollId,
  label,
  suggestedByName: "Sam",
  suggestedByAvatar: avatar,
  suggestedByToken: token,
});

const statusOf = async (id: string) =>
  (
    await db
      .select({ status: options.suggestionStatus })
      .from(options)
      .where(eq(options.id, `${pollId}-${id}`))
  )[0]?.status;

async function resetPoll(change: Partial<typeof polls.$inferInsert> = {}) {
  await db.delete(polls).where(eq(polls.id, pollId));
  await db.insert(polls).values({
    id: pollId,
    creatorId: null,
    creatorName: "Morgan",
    creatorAvatar: { seed: "Morgan", tint: "cbe2d8" },
    title: "F7 test poll",
    type: "single",
    maxChoices: 1,
    suggestionsEnabled: true,
    status: "open",
    createdAt: new Date(),
    closesAt: new Date(Date.now() + 60 * 60 * 1000),
    settledAt: null,
    shareUrl: "tiebreak.test/p/f7",
    ...change,
  });
  await db.insert(options).values({
    id: `${pollId}-pizza`,
    pollId,
    label: "Pizza",
    source: "creator",
    displayOrder: 0,
  });
}

describe("guarded suggestion writes", () => {
  beforeAll(() => resetPoll());
  afterAll(() => db.delete(polls).where(eq(polls.id, pollId)));

  it("inserts a pending suggestion after the existing options", async () => {
    await expect(
      insertPendingSuggestion(db, suggestion("salads", "Just salads", "t-sam")),
    ).resolves.toBe(true);

    const [row] = await db
      .select()
      .from(options)
      .where(eq(options.id, `${pollId}-salads`));
    expect(row).toMatchObject({
      source: "suggestion",
      suggestionStatus: "pending",
      displayOrder: 1,
      suggestedByName: "Sam",
      suggestedByAvatar: avatar,
      suggestedByToken: "t-sam",
    });
  });

  it("refuses a label already on the ballot, ignoring case and spaces", async () => {
    await expect(
      insertPendingSuggestion(db, suggestion("dupe", "  pizza ", "t-lee")),
    ).resolves.toBe(false);
  });

  it("refuses a second pending suggestion from the same voter", async () => {
    await expect(
      insertPendingSuggestion(db, suggestion("tacos", "Tacos", "t-sam")),
    ).rejects.toMatchObject({ cause: { code: "23505" } });
  });

  it("moves pending to declined once, then reports no change", async () => {
    const decline = {
      pollId,
      optionId: `${pollId}-salads`,
      from: "pending" as const,
      to: "declined" as const,
      requireOpenPoll: false,
    };
    await expect(transitionSuggestion(db, decline)).resolves.toBe(true);
    await expect(transitionSuggestion(db, decline)).resolves.toBe(false);
    expect(await statusOf("salads")).toBe("declined");
  });

  it("lets the voter suggest again after a decline, then blocks the restore", async () => {
    await expect(
      insertPendingSuggestion(db, suggestion("tacos", "Tacos", "t-sam")),
    ).resolves.toBe(true);
    await expect(
      transitionSuggestion(db, {
        pollId,
        optionId: `${pollId}-salads`,
        from: "declined",
        to: "pending",
        requireOpenPoll: false,
      }),
    ).rejects.toMatchObject({ cause: { code: "23505" } });
  });

  it("refuses to suggest or approve on a closed poll", async () => {
    await db
      .update(polls)
      .set({ closesAt: new Date(Date.now() - 1000) })
      .where(eq(polls.id, pollId));

    await expect(
      insertPendingSuggestion(db, suggestion("late", "Late idea", "t-ada")),
    ).resolves.toBe(false);
    await expect(
      transitionSuggestion(db, {
        pollId,
        optionId: `${pollId}-tacos`,
        from: "pending",
        to: "approved",
        requireOpenPoll: true,
      }),
    ).resolves.toBe(false);
    expect(await statusOf("tacos")).toBe("pending");
  });

  it("refuses to suggest when the creator turned suggestions off", async () => {
    await resetPoll({ suggestionsEnabled: false });
    await expect(
      insertPendingSuggestion(db, suggestion("off", "Off idea", "t-ada")),
    ).resolves.toBe(false);
  });
});
```

If the driver surfaces the Postgres code at the top level rather than under `cause`, change the two `rejects` matchers to whatever shape the first red run prints, and keep `isUniqueViolation` in `packages/api/src/polls.ts` as the single reader of that shape (it already checks both).

- [ ] **Step 2: Run it and confirm it fails.**

Run: `pnpm --filter @tiebreak-app/db exec vitest run src/suggestions.integration.test.ts`
Expected: FAIL, cannot resolve `./suggestions`.

- [ ] **Step 3: Implement the statements.** Create `packages/db/src/suggestions.ts`:

```ts
import { and, eq, sql } from "drizzle-orm";

import type { Database } from "./index";
import { type Avatar, type Option, options } from "./schema/polls";

export type SuggestionStatus = NonNullable<Option["suggestionStatus"]>;

/** Insert a pending suggestion only while the poll still accepts it. */
export async function insertPendingSuggestion(
  db: Database,
  suggestion: {
    id: string;
    pollId: string;
    label: string;
    suggestedByName: string;
    suggestedByAvatar: Avatar;
    suggestedByToken: string;
  },
): Promise<boolean> {
  const result = await db.execute(sql`
    insert into options (
      id, poll_id, label, source, display_order, suggestion_status,
      suggested_by_name, suggested_by_avatar, suggested_by_token
    )
    select
      ${suggestion.id}, p.id, ${suggestion.label}, 'suggestion'::option_source,
      coalesce((select max(o.display_order) from options o where o.poll_id = p.id), -1) + 1,
      'pending'::suggestion_status,
      ${suggestion.suggestedByName},
      ${JSON.stringify(suggestion.suggestedByAvatar)}::jsonb,
      ${suggestion.suggestedByToken}
    from polls p
    where p.id = ${suggestion.pollId}
      and p.status = 'open'
      and p.closes_at > now()
      and p.suggestions_enabled
      and not exists (
        select 1 from options o
        where o.poll_id = p.id
          and lower(btrim(o.label)) = lower(btrim(${suggestion.label}))
          and (o.source = 'creator' or o.suggestion_status in ('pending', 'approved'))
      )
    returning id
  `);

  return result.rows.length > 0;
}

/** Move a suggestion between statuses only if it is still in `from`. */
export async function transitionSuggestion(
  db: Database,
  transition: {
    pollId: string;
    optionId: string;
    from: SuggestionStatus;
    to: SuggestionStatus;
    requireOpenPoll: boolean;
  },
): Promise<boolean> {
  const moved = await db
    .update(options)
    .set({ suggestionStatus: transition.to })
    .where(
      and(
        eq(options.id, transition.optionId),
        eq(options.pollId, transition.pollId),
        eq(options.suggestionStatus, transition.from),
        transition.requireOpenPoll
          ? sql`exists (select 1 from polls p where p.id = ${transition.pollId} and p.status = 'open' and p.closes_at > now())`
          : undefined,
      ),
    )
    .returning({ id: options.id });

  return moved.length > 0;
}
```

Before writing, confirm with Context7 (`/drizzle-team/drizzle-orm-docs`) what `db.execute` returns on `neon-http`. If it has no `rows`, use the field the docs name.

- [ ] **Step 4: Run the test.** Expected: PASS, 7 tests.

- [ ] **Step 5: Commit.**

```bash
git add packages/db/src/suggestions.ts packages/db/src/suggestions.integration.test.ts
git commit -m "feat: add guarded suggestion writes"
```

### Task 3: Seed adopts an owner

**Files:**
- Modify: `packages/db/src/seed-data.ts`, `packages/db/src/seed.ts`
- Test: `packages/db/src/seed-data.test.ts`

**Interfaces:**
- Produces: `buildSeedRows(now?: Date, creatorId: string | null = null)`; `seed(now?: Date, creatorEmail = process.env.SEED_CREATOR_EMAIL)`.

- [ ] **Step 1: Write the failing test.** Append to `packages/db/src/seed-data.test.ts`:

```ts
  it("assigns every fixture poll to the adopting creator", () => {
    const now = new Date("2026-09-17T15:00:00Z");

    expect(
      buildSeedRows(now, "user-42").polls.every(
        (poll) => poll.creatorId === "user-42",
      ),
    ).toBe(true);
    expect(buildSeedRows(now).polls.every((poll) => poll.creatorId === null)).toBe(
      true,
    );
  });
```

- [ ] **Step 2: Run it.** `pnpm --filter @tiebreak-app/db exec vitest run src/seed-data.test.ts`. Expected: FAIL, `creatorId` is `null`.

- [ ] **Step 3: Implement.** In `seed-data.ts` change the signature to `buildSeedRows(now?: Date, creatorId: string | null = null)` and replace `creatorId: null,` with `creatorId,`. In `seed.ts`:

```ts
import { eq, inArray } from "drizzle-orm";
import { user } from "./schema/auth";

export async function seed(
  now?: Date,
  creatorEmail = process.env.SEED_CREATOR_EMAIL,
) {
  // ...existing DATABASE_URL check and createDb...
  let creatorId: string | null = null;
  if (creatorEmail) {
    const [owner] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, creatorEmail))
      .limit(1);
    if (!owner) {
      throw new Error(
        `SEED_CREATOR_EMAIL ${creatorEmail} has no account. Sign in with Google once, then seed again.`,
      );
    }
    creatorId = owner.id;
  }
  const rows = buildSeedRows(now, creatorId);
  // ...existing batch...
}
```

- [ ] **Step 4: Run the db unit tests.** `pnpm --filter @tiebreak-app/db exec vitest run src/seed-data.test.ts src/polls-schema.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit.** `git commit -am "feat: let the seed adopt a creator for the fixture polls"`

### Task 4: `polls.suggest` and `mySuggestion`

**Files:**
- Create: `packages/api/src/suggestions.ts`, `packages/api/src/suggestions.test.ts`
- Modify: `packages/api/src/polls.ts`, `packages/api/src/routers/index.ts`, `package.json`

**Interfaces:**
- Consumes: `insertPendingSuggestion` (Task 2).
- Produces: `polls.suggest({ pollId, label, voterName, voterAvatar, voterToken }) → { optionId, label }`; `polls.getVotePage` result gains `mySuggestion: { label: string } | null`.

- [ ] **Step 1: Write the failing tests.** Create `packages/api/src/suggestions.test.ts`:

```ts
import { beforeEach, describe, expect, test, vi } from "vitest";

const writes = vi.hoisted(() => ({
  insertPendingSuggestion: vi.fn(),
  transitionSuggestion: vi.fn(),
}));
vi.mock("@tiebreak-app/db/suggestions", () => writes);

import { appRouter } from "./routers/index";

const option = (change: Record<string, unknown>) => ({
  id: "pizza",
  pollId: "poll-1",
  label: "Pizza",
  source: "creator",
  displayOrder: 0,
  suggestionStatus: null,
  suggestedByName: null,
  suggestedByAvatar: null,
  suggestedByToken: null,
  ...change,
});

const sam = { seed: "Sam", tint: "f6e0a4" };
const poll = {
  id: "poll-1",
  creatorId: "user-42",
  creatorName: "Morgan",
  creatorAvatar: { seed: "Morgan", tint: "cbe2d8" },
  title: "Friday dinner",
  type: "single",
  maxChoices: 1,
  suggestionsEnabled: true,
  status: "open",
  closesAt: new Date(Date.now() + 60 * 60 * 1000),
  options: [
    option({}),
    option({
      id: "salads",
      label: "Just salads",
      source: "suggestion",
      displayOrder: 1,
      suggestionStatus: "pending",
      suggestedByName: "Sam",
      suggestedByAvatar: sam,
      suggestedByToken: "t-sam",
    }),
    option({
      id: "sushi",
      label: "Sushi",
      source: "suggestion",
      displayOrder: 2,
      suggestionStatus: "approved",
      suggestedByName: "Lee",
      suggestedByAvatar: { seed: "Lee", tint: "e3d2f2" },
    }),
    option({
      id: "kebab",
      label: "Kebab",
      source: "suggestion",
      displayOrder: 3,
      suggestionStatus: "declined",
      suggestedByName: "Ada",
      suggestedByAvatar: { seed: "Ada", tint: "f8c9b9" },
      suggestedByToken: "t-ada",
    }),
  ],
  votes: [{ optionId: "pizza" }, { optionId: "pizza" }, { optionId: "sushi" }],
};

function callerFor(
  row: Record<string, unknown> | null = poll,
  userId: string | null = "user-42",
) {
  return appRouter.createCaller({
    auth: null,
    origin: "https://tiebreak.example",
    session: userId ? { user: { id: userId, name: "Morgan" } } : null,
    db: {
      query: {
        polls: { findFirst: vi.fn().mockResolvedValue(row) },
        votes: { findFirst: vi.fn().mockResolvedValue(undefined) },
      },
    },
  } as never);
}

beforeEach(() => {
  writes.insertPendingSuggestion.mockReset().mockResolvedValue(true);
  writes.transitionSuggestion.mockReset().mockResolvedValue(true);
});

describe("polls.suggest", () => {
  const input = {
    pollId: "poll-1",
    label: "  Tacos  ",
    voterName: "  Priya ",
    voterAvatar: { seed: "Priya", tint: "f8c9b9" },
    voterToken: "t-priya",
  };

  test("stores a trimmed pending suggestion without a session", async () => {
    const result = await callerFor(poll, null).polls.suggest(input);

    expect(result).toEqual({
      optionId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      label: "Tacos",
    });
    expect(writes.insertPendingSuggestion).toHaveBeenCalledWith(
      expect.anything(),
      {
        id: result.optionId,
        pollId: "poll-1",
        label: "Tacos",
        suggestedByName: "Priya",
        suggestedByAvatar: { seed: "Priya", tint: "f8c9b9" },
        suggestedByToken: "t-priya",
      },
    );
  });

  test.each([
    ["a missing poll", null, input, "NOT_FOUND"],
    [
      "suggestions turned off",
      { ...poll, suggestionsEnabled: false },
      input,
      "FORBIDDEN",
    ],
    ["a settled poll", { ...poll, status: "settled" }, input, "CONFLICT"],
    [
      "a poll past its deadline",
      { ...poll, closesAt: new Date(Date.now() - 1000) },
      input,
      "CONFLICT",
    ],
    ["a label on the ballot", poll, { ...input, label: " pizza" }, "CONFLICT"],
    ["a label already pending", poll, { ...input, label: "JUST SALADS" }, "CONFLICT"],
    ["a voter with one pending", poll, { ...input, voterToken: "t-sam" }, "CONFLICT"],
    ["a blank label", poll, { ...input, label: "   " }, "BAD_REQUEST"],
    ["a label over 80 characters", poll, { ...input, label: "x".repeat(81) }, "BAD_REQUEST"],
    ["a blank name", poll, { ...input, voterName: " " }, "BAD_REQUEST"],
  ])("rejects %s", async (_case, row, value, code) => {
    await expect(callerFor(row, null).polls.suggest(value)).rejects.toMatchObject({
      code,
    });
    expect(writes.insertPendingSuggestion).not.toHaveBeenCalled();
  });

  test("allows a label that was declined before", async () => {
    await expect(
      callerFor(poll, null).polls.suggest({ ...input, label: "Kebab" }),
    ).resolves.toMatchObject({ label: "Kebab" });
  });

  test("reports a conflict when the guarded insert loses a race", async () => {
    writes.insertPendingSuggestion.mockResolvedValue(false);
    await expect(callerFor(poll, null).polls.suggest(input)).rejects.toMatchObject({
      code: "CONFLICT",
    });

    writes.insertPendingSuggestion.mockRejectedValue({ cause: { code: "23505" } });
    await expect(callerFor(poll, null).polls.suggest(input)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});

describe("polls.getVotePage suggestions", () => {
  test("shows a voter only their own pending suggestion", async () => {
    const mine = await callerFor(poll, null).polls.getVotePage({
      pollId: "poll-1",
      voterToken: "t-sam",
    });
    const other = await callerFor(poll, null).polls.getVotePage({
      pollId: "poll-1",
      voterToken: "t-priya",
    });

    expect(mine.mySuggestion).toEqual({ label: "Just salads" });
    expect(other.mySuggestion).toBeNull();
    expect(mine.poll.options.map((item) => item.id)).toEqual(["pizza", "sushi"]);
  });
});
```

- [ ] **Step 2: Run and confirm failure.** `pnpm --filter @tiebreak-app/api exec vitest run src/suggestions.test.ts`. Expected: FAIL, `polls.suggest` is not a function.

- [ ] **Step 3: Implement.** In `packages/api/src/polls.ts` change `function isUniqueViolation` to `export function isUniqueViolation`, and in `getVotePage`'s return add, beside `alreadyVoted`:

```ts
      mySuggestion:
        poll.options
          .filter(
            (option) =>
              option.suggestionStatus === "pending" &&
              option.suggestedByToken === input.voterToken,
          )
          .map((option) => ({ label: option.label }))[0] ?? null,
```

Create `packages/api/src/suggestions.ts`:

```ts
import type { Option, Poll } from "@tiebreak-app/db/schema/polls";
import { insertPendingSuggestion } from "@tiebreak-app/db/suggestions";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { publicProcedure } from "./index";
import { isUniqueViolation } from "./polls";

const suggestInput = z.object({
  pollId: z.string().min(1),
  label: z.string().trim().min(1).max(80),
  voterName: z.string().trim().min(1),
  voterAvatar: z.object({ seed: z.string().min(1), tint: z.string().min(1) }),
  voterToken: z.string().min(1),
});

const isClosed = (poll: Pick<Poll, "status" | "closesAt">) =>
  poll.status === "settled" || poll.closesAt <= new Date();

const isOnBallot = (option: Option) =>
  option.source === "creator" || option.suggestionStatus === "approved";

const sameLabel = (left: string, right: string) =>
  left.trim().toLowerCase() === right.trim().toLowerCase();

const alreadyWaiting = () =>
  new TRPCError({
    code: "CONFLICT",
    message: "You already have a suggestion waiting.",
  });

export const suggest = publicProcedure
  .input(suggestInput)
  .mutation(async ({ ctx, input }) => {
    const poll = await ctx.db.query.polls.findFirst({
      where: (polls, { eq }) => eq(polls.id, input.pollId),
      with: { options: true },
    });

    if (!poll) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });
    }
    if (!poll.suggestionsEnabled) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Suggestions are off for this poll.",
      });
    }
    if (isClosed(poll)) {
      throw new TRPCError({ code: "CONFLICT", message: "Voting has closed." });
    }
    if (
      poll.options.some(
        (option) =>
          (isOnBallot(option) || option.suggestionStatus === "pending") &&
          sameLabel(option.label, input.label),
      )
    ) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "That one is already on the ballot.",
      });
    }
    if (
      poll.options.some(
        (option) =>
          option.suggestionStatus === "pending" &&
          option.suggestedByToken === input.voterToken,
      )
    ) {
      throw alreadyWaiting();
    }

    const optionId = crypto.randomUUID();
    const inserted = await insertPendingSuggestion(ctx.db, {
      id: optionId,
      pollId: input.pollId,
      label: input.label,
      suggestedByName: input.voterName,
      suggestedByAvatar: input.voterAvatar,
      suggestedByToken: input.voterToken,
    }).catch((error: unknown) => {
      if (isUniqueViolation(error)) throw alreadyWaiting();
      throw error;
    });
    if (!inserted) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "The poll changed. Try again.",
      });
    }

    return { optionId, label: input.label };
  });
```

Wire it in `packages/api/src/routers/index.ts`: import `suggest` from `"../suggestions"` and add `suggest,` to the `polls` router. In the root `package.json` change the `test` script's API half to `pnpm --filter @tiebreak-app/api exec vitest run` so every API test file runs.

- [ ] **Step 4: Run the API tests.** `pnpm --filter @tiebreak-app/api exec vitest run`. Expected: PASS, including the existing `polls.test.ts`.

- [ ] **Step 5: Commit.** `git add packages/api package.json && git commit -m "feat: let voters suggest an option"`

### Task 5: `polls.getCreatorPoll`

**Files:**
- Modify: `packages/api/src/suggestions.ts`, `packages/api/src/suggestions.test.ts`, `packages/api/src/routers/index.ts`

**Interfaces:**
- Produces:

```ts
polls.getCreatorPoll({ pollId }) → {
  id: string; title: string; status: "open" | "settled"; closesAt: string;
  options: Array<{ id: string; label: string; voteCount: number;
                   suggestedBy: { name: string; avatar: Avatar } | null }>;
  pending: Array<{ id: string; label: string;
                   suggestedBy: { name: string; avatar: Avatar } }>;
}
```

- [ ] **Step 1: Write the failing tests.** Append to `suggestions.test.ts`:

```ts
describe("polls.getCreatorPoll", () => {
  test("returns the ballot with derived counts and the pending list", async () => {
    await expect(
      callerFor().polls.getCreatorPoll({ pollId: "poll-1" }),
    ).resolves.toEqual({
      id: "poll-1",
      title: "Friday dinner",
      status: "open",
      closesAt: poll.closesAt.toISOString(),
      options: [
        { id: "pizza", label: "Pizza", voteCount: 2, suggestedBy: null },
        {
          id: "sushi",
          label: "Sushi",
          voteCount: 1,
          suggestedBy: { name: "Lee", avatar: { seed: "Lee", tint: "e3d2f2" } },
        },
      ],
      pending: [
        {
          id: "salads",
          label: "Just salads",
          suggestedBy: { name: "Sam", avatar: sam },
        },
      ],
    });
  });

  test("reports a poll past its deadline as settled", async () => {
    await expect(
      callerFor({ ...poll, closesAt: new Date(Date.now() - 1000) }).polls.getCreatorPoll({
        pollId: "poll-1",
      }),
    ).resolves.toMatchObject({ status: "settled" });
  });

  test.each([
    ["a signed-out visitor", poll, null, "UNAUTHORIZED"],
    ["another creator", poll, "user-7", "NOT_FOUND"],
    ["an unowned fixture poll", { ...poll, creatorId: null }, "user-42", "NOT_FOUND"],
    ["a missing poll", null, "user-42", "NOT_FOUND"],
  ])("hides the poll from %s", async (_case, row, userId, code) => {
    await expect(
      callerFor(row, userId).polls.getCreatorPoll({ pollId: "poll-1" }),
    ).rejects.toMatchObject({ code });
  });
});
```

- [ ] **Step 2: Run and confirm failure.** Expected: FAIL, `getCreatorPoll` is not a function.

- [ ] **Step 3: Implement.** Add to `packages/api/src/suggestions.ts` (import `protectedProcedure` from `"./index"` and `Context` from `"./context"`):

```ts
const notFound = () =>
  new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });

async function findOwnedPoll(ctx: Context, userId: string, pollId: string) {
  const poll = await ctx.db.query.polls.findFirst({
    where: (polls, { eq }) => eq(polls.id, pollId),
    with: { options: true, votes: { columns: { optionId: true } } },
  });
  if (!poll || poll.creatorId !== userId) throw notFound();
  return poll;
}

const credit = (option: Option) =>
  option.suggestedByName && option.suggestedByAvatar
    ? { name: option.suggestedByName, avatar: option.suggestedByAvatar }
    : null;

export const getCreatorPoll = protectedProcedure
  .input(z.object({ pollId: z.string().min(1) }))
  .query(async ({ ctx, input }) => {
    const poll = await findOwnedPoll(ctx, ctx.session.user.id, input.pollId);
    const inOrder = poll.options.toSorted(
      (left, right) => left.displayOrder - right.displayOrder,
    );

    return {
      id: poll.id,
      title: poll.title,
      status: isClosed(poll) ? ("settled" as const) : poll.status,
      closesAt: poll.closesAt.toISOString(),
      options: inOrder.filter(isOnBallot).map((option) => ({
        id: option.id,
        label: option.label,
        voteCount: poll.votes.filter((vote) => vote.optionId === option.id)
          .length,
        suggestedBy: credit(option),
      })),
      pending: inOrder.flatMap((option) => {
        const suggestedBy = credit(option);
        return option.suggestionStatus === "pending" && suggestedBy
          ? [{ id: option.id, label: option.label, suggestedBy }]
          : [];
      }),
    };
  });
```

Wire `getCreatorPoll` into the `polls` router.

- [ ] **Step 4: Run.** `pnpm --filter @tiebreak-app/api exec vitest run`. Expected: PASS.

- [ ] **Step 5: Commit.** `git commit -am "feat: add the creator's poll query"`

### Task 6: `polls.moderateSuggestion`

**Files:**
- Modify: `packages/api/src/suggestions.ts`, `packages/api/src/suggestions.test.ts`, `packages/api/src/routers/index.ts`

**Interfaces:**
- Consumes: `transitionSuggestion` (Task 2), `findOwnedPoll` (Task 5).
- Produces: `polls.moderateSuggestion({ pollId, optionId, action: "approve" | "decline" | "restore" }) → { optionId, label, suggestionStatus }`.

- [ ] **Step 1: Write the failing tests.** Append to `suggestions.test.ts`:

```ts
describe("polls.moderateSuggestion", () => {
  const rule = (
    action: "approve" | "decline" | "restore",
    optionId: string,
    row: Record<string, unknown> | null = poll,
    userId: string | null = "user-42",
  ) =>
    callerFor(row, userId).polls.moderateSuggestion({
      pollId: "poll-1",
      optionId,
      action,
    });

  test.each([
    ["approve", "salads", "pending", "approved", true],
    ["decline", "salads", "pending", "declined", false],
    ["restore", "kebab", "declined", "pending", false],
  ] as const)(
    "%s moves the suggestion",
    async (action, optionId, from, to, requireOpenPoll) => {
      await expect(rule(action, optionId)).resolves.toMatchObject({
        optionId,
        suggestionStatus: to,
      });
      expect(writes.transitionSuggestion).toHaveBeenCalledWith(
        expect.anything(),
        { pollId: "poll-1", optionId, from, to, requireOpenPoll },
      );
    },
  );

  test.each([
    ["approve", "sushi", "approved"],
    ["decline", "kebab", "declined"],
    ["restore", "salads", "pending"],
  ] as const)(
    "%s is a no-op when it already happened",
    async (action, optionId, status) => {
      await expect(rule(action, optionId)).resolves.toMatchObject({
        suggestionStatus: status,
      });
      expect(writes.transitionSuggestion).not.toHaveBeenCalled();
    },
  );

  test.each([
    ["decline", "sushi"],
    ["restore", "sushi"],
    ["approve", "kebab"],
  ] as const)("%s rejects a suggestion in the wrong state", async (action, optionId) => {
    await expect(rule(action, optionId)).rejects.toMatchObject({ code: "CONFLICT" });
    expect(writes.transitionSuggestion).not.toHaveBeenCalled();
  });

  test("refuses to approve onto a closed poll but still lets the owner decline", async () => {
    const closed = { ...poll, closesAt: new Date(Date.now() - 1000) };

    await expect(rule("approve", "salads", closed)).rejects.toMatchObject({
      code: "CONFLICT",
    });
    await expect(rule("decline", "salads", closed)).resolves.toMatchObject({
      suggestionStatus: "declined",
    });
  });

  test("reports a conflict when the guarded update loses a race", async () => {
    writes.transitionSuggestion.mockResolvedValue(false);
    await expect(rule("approve", "salads")).rejects.toMatchObject({ code: "CONFLICT" });

    writes.transitionSuggestion.mockRejectedValue({ cause: { code: "23505" } });
    await expect(rule("restore", "kebab")).rejects.toMatchObject({ code: "CONFLICT" });
  });

  test.each([
    ["a signed-out visitor", "salads", poll, null, "UNAUTHORIZED"],
    ["another creator", "salads", poll, "user-7", "NOT_FOUND"],
    ["a creator option", "pizza", poll, "user-42", "NOT_FOUND"],
    ["an unknown option", "nope", poll, "user-42", "NOT_FOUND"],
  ] as const)("rejects %s", async (_case, optionId, row, userId, code) => {
    await expect(rule("approve", optionId, row, userId)).rejects.toMatchObject({ code });
    expect(writes.transitionSuggestion).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run and confirm failure.** Expected: FAIL, `moderateSuggestion` is not a function.

- [ ] **Step 3: Implement.** Add to `packages/api/src/suggestions.ts` (extend the db import with `transitionSuggestion`):

```ts
const TRANSITIONS = {
  approve: { from: "pending", to: "approved", requireOpenPoll: true },
  decline: { from: "pending", to: "declined", requireOpenPoll: false },
  restore: { from: "declined", to: "pending", requireOpenPoll: false },
} as const;

const conflict = (message: string) => new TRPCError({ code: "CONFLICT", message });

export const moderateSuggestion = protectedProcedure
  .input(
    z.object({
      pollId: z.string().min(1),
      optionId: z.string().min(1),
      action: z.enum(["approve", "decline", "restore"]),
    }),
  )
  .mutation(async ({ ctx, input }) => {
    const poll = await findOwnedPoll(ctx, ctx.session.user.id, input.pollId);
    const option = poll.options.find(
      (item) => item.id === input.optionId && item.source === "suggestion",
    );
    if (!option) throw notFound();

    const transition = TRANSITIONS[input.action];
    const result = {
      optionId: option.id,
      label: option.label,
      suggestionStatus: transition.to,
    };
    if (option.suggestionStatus === transition.to) return result;
    if (option.suggestionStatus !== transition.from) {
      throw conflict("That suggestion was already ruled on.");
    }
    if (transition.requireOpenPoll && isClosed(poll)) {
      throw conflict("Voting has closed.");
    }

    const moved = await transitionSuggestion(ctx.db, {
      pollId: poll.id,
      optionId: option.id,
      ...transition,
    }).catch((error: unknown) => {
      if (isUniqueViolation(error)) {
        throw conflict(`${option.suggestedByName} has sent a newer suggestion.`);
      }
      throw error;
    });
    if (!moved) throw conflict("That suggestion was already ruled on.");

    return result;
  });
```

Wire `moderateSuggestion` into the `polls` router.

- [ ] **Step 4: Run all API tests and types.** `pnpm --filter @tiebreak-app/api exec vitest run && pnpm check-types`. Expected: PASS.

- [ ] **Step 5: Commit.** `git commit -am "feat: let the owner approve, decline and restore suggestions"`

### Task 7: Voter suggest entry and dialog

**Files:**
- Create: `apps/web/src/app/p/[pollId]/suggestion-entry.tsx`, `apps/web/src/app/p/[pollId]/suggestion-entry.test.tsx`
- Modify: `apps/web/src/app/p/[pollId]/vote-page.tsx`, `apps/web/src/app/p/[pollId]/vote-page.test.tsx`

**Interfaces:**
- Consumes: `trpc.polls.suggest`, `getVotePage().mySuggestion`.
- Produces:

```ts
<SuggestionEntry
  pollId={string} voterToken={string} creatorName={string}
  name={string} onNameChange={(name: string) => void}
  avatar={{ seed: string; tint: string }}
  pendingLabel={string | null}   // from getVotePage().mySuggestion
/>
```

Use the `shadcn` skill for the dialog primitive (it is already in `packages/ui`; restyle, do not re-add) and the `frontend-design` skill to hold the sheet to the handoff values.

- [ ] **Step 1: Write the failing tests.** Create `suggestion-entry.test.tsx`:

```tsx
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

const mutateAsync = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-query", () => ({
  useMutation: vi.fn(() => ({ mutateAsync, isPending: false })),
}));
vi.mock("@/utils/trpc", () => ({
  trpc: { polls: { suggest: { mutationOptions: () => ({}) } } },
}));

import { SuggestionEntry } from "./suggestion-entry";

function Harness({
  initialName = "Priya",
  pendingLabel = null,
}: {
  initialName?: string;
  pendingLabel?: string | null;
}) {
  const [name, setName] = useState(initialName);
  return (
    <SuggestionEntry
      pollId="pizza-night"
      voterToken="t-priya"
      creatorName="Morgan"
      name={name}
      onNameChange={setName}
      avatar={{ seed: "Priya", tint: "f8c9b9" }}
      pendingLabel={pendingLabel}
    />
  );
}

const trigger = () => screen.getByRole("button", { name: "Suggest something else" });
const idea = () => screen.getByLabelText("Your idea");
const send = () => screen.getByRole("button", { name: "Send suggestion" });

describe("SuggestionEntry", () => {
  afterEach(() => {
    cleanup();
    mutateAsync.mockReset();
  });

  test("opens a labelled modal with focus on the idea field", async () => {
    render(<Harness />);
    await userEvent.click(trigger());

    const dialog = screen.getByRole("dialog", { name: "Suggest something else" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    await waitFor(() => expect(idea()).toHaveFocus());
    expect(screen.getByLabelText("Your name")).toHaveValue("Priya");
  });

  test("keeps Send disabled until the idea and the name are filled", async () => {
    render(<Harness initialName="" />);
    await userEvent.click(trigger());

    expect(send()).toBeDisabled();
    await userEvent.type(idea(), "Tacos");
    expect(send()).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Your name"), "Priya");
    expect(send()).toBeEnabled();
  });

  test("traps Tab inside the dialog", async () => {
    render(<Harness />);
    await userEvent.click(trigger());
    await waitFor(() => expect(idea()).toHaveFocus());
    const dialog = screen.getByRole("dialog");

    for (let press = 0; press < 6; press += 1) {
      await userEvent.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });

  test.each([
    ["Escape", () => userEvent.keyboard("{Escape}")],
    ["Cancel", () => userEvent.click(screen.getByRole("button", { name: "Cancel" }))],
  ])("%s closes the dialog and returns focus to the trigger", async (_name, close) => {
    render(<Harness />);
    await userEvent.click(trigger());
    await waitFor(() => expect(idea()).toHaveFocus());
    await close();

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  test("sends the suggestion, announces it, and moves focus to the waiting line", async () => {
    mutateAsync.mockResolvedValue({ optionId: "o-1", label: "Tacos" });
    render(<Harness />);
    await userEvent.click(trigger());
    await userEvent.type(idea(), "  Tacos ");
    await userEvent.click(send());

    expect(mutateAsync).toHaveBeenCalledWith({
      pollId: "pizza-night",
      label: "Tacos",
      voterName: "Priya",
      voterAvatar: { seed: "Priya", tint: "f8c9b9" },
      voterToken: "t-priya",
    });
    const waiting = await screen.findByText("Your suggestion “Tacos” is waiting on Morgan.");
    await waitFor(() => expect(waiting).toHaveFocus());
    expect(screen.getByRole("status")).toHaveTextContent(
      "Suggestion sent. Morgan decides if it joins the ballot.",
    );
    expect(
      screen.queryByRole("button", { name: "Suggest something else" }),
    ).not.toBeInTheDocument();
  });

  test("keeps the draft and shows the server's reason when a send is refused", async () => {
    mutateAsync.mockRejectedValue({
      data: { code: "CONFLICT" },
      message: "That one is already on the ballot.",
    });
    render(<Harness />);
    await userEvent.click(trigger());
    await userEvent.type(idea(), "Pizza");
    await userEvent.click(send());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That one is already on the ballot.",
    );
    expect(idea()).toHaveValue("Pizza");
  });

  test("shows a generic message for an unexpected failure", async () => {
    mutateAsync.mockRejectedValue(new Error("ECONNRESET"));
    render(<Harness />);
    await userEvent.click(trigger());
    await userEvent.type(idea(), "Tacos");
    await userEvent.click(send());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not send your suggestion. Try again.",
    );
  });

  test("shows the waiting line instead of the trigger for a returning suggester", () => {
    render(<Harness pendingLabel="Just order salads" />);

    expect(
      screen.getByText("Your suggestion “Just order salads” is waiting on Morgan."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Suggest something else" }),
    ).not.toBeInTheDocument();
  });
});
```

And in `vote-page.test.tsx`: add `suggest: { mutationOptions: () => ({}) },` to the mocked `trpc.polls`, add `mySuggestion: null` to `data` and `mySuggestion: { label: string } | null` to `VotePageData`, then add:

```tsx
  test("offers suggestions only when the creator enabled them", () => {
    queryState.data = data;
    const { unmount } = render(<VotePage pollId="pizza-night" />);
    expect(
      screen.getByRole("button", { name: "Suggest something else" }),
    ).toBeInTheDocument();
    unmount();

    queryState.data = { ...data, poll: { ...data.poll, suggestionsEnabled: false } };
    render(<VotePage pollId="pizza-night" />);
    expect(
      screen.queryByRole("button", { name: "Suggest something else" }),
    ).not.toBeInTheDocument();
  });
```

- [ ] **Step 2: Run and confirm failure.** `pnpm --filter web exec vitest run "src/app/p/[pollId]"`. Expected: FAIL, cannot resolve `./suggestion-entry`.

- [ ] **Step 3: Implement `suggestion-entry.tsx`.**

```tsx
"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "@tiebreak-app/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@tiebreak-app/ui/components/dialog";
import { Input } from "@tiebreak-app/ui/components/input";
import { Label } from "@tiebreak-app/ui/components/label";
import { useRef, useState } from "react";
import { trpc } from "@/utils/trpc";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";
const AUTHORED_ERROR_CODES = new Set(["CONFLICT", "FORBIDDEN"]);

function sendErrorMessage(error: unknown) {
  const candidate = error as { data?: { code?: string }; message?: string };
  return candidate.data?.code &&
    AUTHORED_ERROR_CODES.has(candidate.data.code) &&
    candidate.message
    ? candidate.message
    : "Could not send your suggestion. Try again.";
}

export function SuggestionEntry({
  pollId,
  voterToken,
  creatorName,
  name,
  onNameChange,
  avatar,
  pendingLabel,
}: {
  pollId: string;
  voterToken: string;
  creatorName: string;
  name: string;
  onNameChange: (name: string) => void;
  avatar: { seed: string; tint: string };
  pendingLabel: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [idea, setIdea] = useState("");
  const [sentLabel, setSentLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const ideaRef = useRef<HTMLInputElement>(null);
  const waitingRef = useRef<HTMLParagraphElement>(null);
  const suggest = useMutation(trpc.polls.suggest.mutationOptions());

  const waitingLabel = sentLabel ?? pendingLabel;
  const canSend =
    idea.trim().length > 0 && name.trim().length > 0 && !suggest.isPending;

  async function send() {
    setError(null);
    try {
      const sent = await suggest.mutateAsync({
        pollId,
        label: idea.trim(),
        voterName: name.trim(),
        voterAvatar: avatar,
        voterToken,
      });
      setSentLabel(sent.label);
      setIdea("");
      setOpen(false);
    } catch (cause) {
      setError(sendErrorMessage(cause));
    }
  }

  return (
    <div className="mt-3">
      {waitingLabel ? (
        <p
          ref={waitingRef}
          tabIndex={-1}
          className={`rounded-[18px] bg-cream-deep px-4 py-3 font-body text-[0.9375rem] text-cocoa ${focusRing}`}
        >
          Your suggestion “{waitingLabel}” is waiting on {creatorName}.
        </p>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          className={`min-h-11 w-full font-body font-bold text-[0.9375rem] text-cocoa underline decoration-dashed underline-offset-4 ${focusRing}`}
          onClick={() => setOpen(true)}
        >
          Suggest something else
        </button>
      )}
      <p role="status" className="sr-only">
        {sentLabel
          ? `Suggestion sent. ${creatorName} decides if it joins the ballot.`
          : ""}
      </p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          role="dialog"
          aria-modal="true"
          showCloseButton={false}
          initialFocus={ideaRef}
          finalFocus={() => waitingRef.current ?? triggerRef.current}
          className="fixed inset-x-0 top-auto bottom-0 mx-auto w-[calc(100%-2.5rem)] max-w-[335px] translate-x-0 translate-y-0 gap-0 rounded-[26px] border-[2.5px] border-cocoa bg-card p-[26px_22px_22px] text-cocoa sm:bottom-5"
        >
          <DialogTitle className="font-display font-extrabold text-[1.625rem] leading-tight tracking-tight">
            Suggest something else
          </DialogTitle>
          <DialogDescription className="mt-3 font-body text-base text-cocoa-soft leading-body">
            {creatorName} decides if it joins the ballot. If it does, it starts
            at 0 votes.
          </DialogDescription>
          <form
            className="mt-[18px] grid gap-2.5"
            onSubmit={(event) => {
              event.preventDefault();
              if (canSend) void send();
            }}
          >
            <Label htmlFor="suggestion-idea">Your idea</Label>
            <Input
              ref={ideaRef}
              id="suggestion-idea"
              className={`!h-12 min-h-12 rounded-full bg-cream ${focusRing}`}
              value={idea}
              maxLength={80}
              required
              aria-describedby={error ? "suggestion-error" : undefined}
              onChange={(event) => setIdea(event.target.value)}
            />
            <Label className="mt-2" htmlFor="suggestion-name">
              Your name
            </Label>
            <Input
              id="suggestion-name"
              className={`!h-12 min-h-12 rounded-full bg-cream ${focusRing}`}
              value={name}
              required
              autoComplete="name"
              onChange={(event) => onNameChange(event.target.value)}
            />
            {error ? (
              <p
                id="suggestion-error"
                role="alert"
                className="font-body font-bold text-cocoa text-sm"
              >
                {error}
              </p>
            ) : null}
            <Button
              type="submit"
              disabled={!canSend}
              className={`mt-2.5 min-h-[52px] bg-teal text-cream shadow-press-teal hover:bg-teal-deep disabled:bg-cream-deep disabled:text-cocoa-soft disabled:opacity-100 disabled:shadow-none ${focusRing}`}
            >
              Send suggestion
            </Button>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  className={`min-h-12 ${focusRing}`}
                />
              }
            >
              Cancel
            </DialogClose>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
```

Then in `vote-page.tsx`, import `SuggestionEntry` and render it between the ballot `</form>` and the "Votes are final" note:

```tsx
          {poll.suggestionsEnabled ? (
            <SuggestionEntry
              pollId={pollId}
              voterToken={voterToken}
              creatorName={poll.creatorName}
              name={state.name}
              onNameChange={(name) => updateState({ name })}
              avatar={{ seed: state.face || FACE_SEEDS[0], tint: activeTint }}
              pendingLabel={votePage.data.mySuggestion?.label ?? null}
            />
          ) : null}
```

- [ ] **Step 4: Run the web tests.** `pnpm --filter web exec vitest run "src/app/p/[pollId]"`. Expected: PASS, including all 13 existing vote-page tests. If the focus or trap tests fail in jsdom, read Base UI's `Dialog.Popup` `initialFocus`/`finalFocus` docs through Context7 (`/websites/base-ui_react`) and fix the component. Do not weaken the assertions.

- [ ] **Step 5: Commit.** `git add "apps/web/src/app/p/[pollId]" && git commit -m "feat: add the suggest dialog to the vote page"`

### Task 8: Creator poll page and moderation

**Files:**
- Create: `apps/web/src/app/polls/[pollId]/page.tsx`, `creator-poll.tsx`, `pending-suggestion.tsx`, `creator-poll.test.tsx`

**Interfaces:**
- Consumes: `trpc.polls.getCreatorPoll`, `trpc.polls.moderateSuggestion`, `getAvatarUrl` from `apps/web/src/app/p/[pollId]/vote-helpers.ts`.
- Produces: route `/polls/[pollId]`; `<PendingSuggestion suggestion onApprove onDecline busy />`.

- [ ] **Step 1: Write the failing tests.** Create `creator-poll.test.tsx`:

```tsx
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

type CreatorPollData = {
  id: string;
  title: string;
  status: "open" | "settled";
  closesAt: string;
  options: Array<{
    id: string;
    label: string;
    voteCount: number;
    suggestedBy: { name: string; avatar: { seed: string; tint: string } } | null;
  }>;
  pending: Array<{
    id: string;
    label: string;
    suggestedBy: { name: string; avatar: { seed: string; tint: string } };
  }>;
};

const queryState = vi.hoisted(() => ({
  data: undefined as CreatorPollData | undefined,
  isPending: false,
  isError: false,
  refetch: vi.fn(),
}));
const mutateAsync = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-query", () => ({
  useMutation: vi.fn(() => ({ mutateAsync, isPending: false })),
  useQuery: vi.fn(() => queryState),
}));
vi.mock("@/utils/trpc", () => ({
  trpc: {
    polls: {
      getCreatorPoll: { queryOptions: () => ({}) },
      moderateSuggestion: { mutationOptions: () => ({}) },
    },
  },
}));

import CreatorPoll from "./creator-poll";

const sam = {
  id: "salads",
  label: "Just order salads",
  suggestedBy: { name: "Sam", avatar: { seed: "Sam", tint: "f6e0a4" } },
};
const ada = {
  id: "calzone",
  label: "Calzones",
  suggestedBy: { name: "Ada", avatar: { seed: "Ada", tint: "f8c9b9" } },
};
const base: CreatorPollData = {
  id: "pizza-night",
  title: "Pizza night: what are we ordering?",
  status: "open",
  closesAt: "2099-10-01T19:00:00.000Z",
  options: [
    {
      id: "detroit",
      label: "Detroit-style from Emmy’s",
      voteCount: 5,
      suggestedBy: { name: "Priya", avatar: { seed: "Priya", tint: "f8c9b9" } },
    },
    { id: "margherita", label: "Margherita from Lupa", voteCount: 1, suggestedBy: null },
  ],
  pending: [sam],
};

/** The server's answer after a ruling: what the next refetch returns. */
function afterRuling(next: CreatorPollData) {
  const view = render(<CreatorPoll pollId="pizza-night" />);
  queryState.refetch.mockImplementation(async () => {
    queryState.data = next;
    view.rerender(<CreatorPoll pollId="pizza-night" />);
  });
}

const bubble = (name: string) =>
  screen.getByRole("region", { name: `Suggestion from ${name}` });

describe("CreatorPoll", () => {
  beforeEach(() => {
    queryState.data = base;
    queryState.isPending = false;
    queryState.isError = false;
    queryState.refetch.mockReset();
    mutateAsync.mockReset().mockResolvedValue({});
  });
  afterEach(cleanup);

  test("lists the ballot with counts and suggester credit", () => {
    render(<CreatorPoll pollId="pizza-night" />);

    expect(screen.getByRole("heading", { level: 1, name: base.title })).toBeInTheDocument();
    const ballot = screen.getByRole("list", { name: "On the ballot" });
    const [detroit, margherita] = within(ballot).getAllByRole("listitem");
    expect(detroit).toHaveTextContent("Detroit-style from Emmy’s");
    expect(detroit).toHaveTextContent("5 votes");
    expect(detroit).toHaveTextContent("Suggested by Priya");
    expect(margherita).toHaveTextContent("1 vote");
    expect(margherita).not.toHaveTextContent("Suggested by");
    expect(document.body).not.toHaveTextContent(/write-in/i);
  });

  test("shows the pending bubble with the host copy and both rulings", () => {
    render(<CreatorPoll pollId="pizza-night" />);

    const card = bubble("Sam");
    expect(card).toHaveTextContent("Sam suggested: “Just order salads”");
    expect(card).toHaveTextContent(
      "Approve it and it joins with 0 votes — your call, house rules",
    );
    expect(within(card).getByRole("button", { name: "Add it" })).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Not this time" })).toBeInTheDocument();
  });

  test("Add it puts the option on the ballot at 0 votes, announces it, and focuses the ballot heading", async () => {
    afterRuling({
      ...base,
      pending: [],
      options: [
        ...base.options,
        { id: "salads", label: "Just order salads", voteCount: 0, suggestedBy: sam.suggestedBy },
      ],
    });
    await userEvent.click(within(bubble("Sam")).getByRole("button", { name: "Add it" }));

    expect(mutateAsync).toHaveBeenCalledWith({
      pollId: "pizza-night",
      optionId: "salads",
      action: "approve",
    });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Just order salads added to the ballot with 0 votes",
      ),
    );
    const added = within(screen.getByRole("list", { name: "On the ballot" })).getAllByRole(
      "listitem",
    )[2];
    expect(added).toHaveTextContent("0 votes");
    expect(added).toHaveTextContent("Suggested by Sam");
    expect(screen.queryByRole("region", { name: "Suggestion from Sam" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "On the ballot" })).toHaveFocus();
  });

  test("Add it moves focus to the next pending suggestion when one remains", async () => {
    queryState.data = { ...base, pending: [sam, ada] };
    afterRuling({ ...base, pending: [ada] });
    await userEvent.click(within(bubble("Sam")).getByRole("button", { name: "Add it" }));

    await waitFor(() => expect(bubble("Ada")).toHaveFocus());
  });

  test("Not this time declines, announces it, and focuses a receipt with Undo next", async () => {
    afterRuling({ ...base, pending: [] });
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Not this time" }),
    );

    expect(mutateAsync).toHaveBeenCalledWith({
      pollId: "pizza-night",
      optionId: "salads",
      action: "decline",
    });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Suggestion declined — nothing changed on the ballot",
      ),
    );
    const receipt = screen.getByText(/Sam’s suggestion declined/).closest("div");
    expect(receipt).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Undo" })).toHaveFocus();
    expect(screen.getByRole("list", { name: "On the ballot" }).children).toHaveLength(2);
  });

  test("Undo restores the suggestion, announces it, and focuses the restored bubble", async () => {
    afterRuling({ ...base, pending: [] });
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Not this time" }),
    );
    queryState.refetch.mockImplementation(async () => {
      queryState.data = base;
    });
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));

    expect(mutateAsync).toHaveBeenLastCalledWith({
      pollId: "pizza-night",
      optionId: "salads",
      action: "restore",
    });
    await waitFor(() => expect(bubble("Sam")).toHaveFocus());
    expect(screen.getByRole("status")).toHaveTextContent(
      "Suggestion restored. It is waiting on you again.",
    );
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
  });

  test("keeps the bubble and says so when a ruling fails", async () => {
    mutateAsync.mockRejectedValue(new Error("nope"));
    render(<CreatorPoll pollId="pizza-night" />);
    await userEvent.click(within(bubble("Sam")).getByRole("button", { name: "Add it" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "That didn’t go through. Try again.",
      ),
    );
    expect(bubble("Sam")).toBeInTheDocument();
  });

  test("renders a missing-poll message when the poll is not the caller's", () => {
    queryState.data = undefined;
    queryState.isError = true;
    render(<CreatorPoll pollId="nope" />);

    expect(screen.getByRole("heading", { name: "This poll is missing." })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run and confirm failure.** `pnpm --filter web exec vitest run "src/app/polls/[pollId]"`. Expected: FAIL, cannot resolve `./creator-poll`.

- [ ] **Step 3: Implement `pending-suggestion.tsx`.** Values come from `docs/design_handoff_tiebreak/Live Results - Creator.dc.html` lines 138 to 151.

```tsx
import { Button } from "@tiebreak-app/ui/components/button";

import { getAvatarUrl, type Tint } from "../../p/[pollId]/vote-helpers";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";

export type PendingSuggestionData = {
  id: string;
  label: string;
  suggestedBy: { name: string; avatar: { seed: string; tint: string } };
};

export function PendingSuggestion({
  suggestion,
  busy,
  onApprove,
  onDecline,
}: {
  suggestion: PendingSuggestionData;
  busy: boolean;
  onApprove: () => void;
  onDecline: () => void;
}) {
  const { name, avatar } = suggestion.suggestedBy;

  return (
    <section
      id={`pending-${suggestion.id}`}
      tabIndex={-1}
      aria-label={`Suggestion from ${name}`}
      className={`relative mt-[22px] rounded-[22px] border-[2.5px] border-cocoa bg-card px-6 py-5 ${focusRing}`}
    >
      <span
        aria-hidden="true"
        className="-top-[13px] absolute left-[34px] size-[22px] rotate-45 rounded-tl-[3px] border-cocoa border-t-[2.5px] border-l-[2.5px] bg-card"
      />
      <div className="flex flex-wrap items-center gap-[18px]">
        {/* biome-ignore lint/performance/noImgElement: DiceBear SVG avatar */}
        <img
          alt=""
          width={50}
          height={50}
          className="size-[50px] flex-none rounded-full border-[2.5px] border-cocoa"
          style={{ backgroundColor: `#${avatar.tint}` }}
          src={getAvatarUrl(avatar.seed, avatar.tint as Tint)}
        />
        <div className="min-w-60 flex-1">
          <p className="font-body font-extrabold text-[1.0625rem]">
            {name} suggested: “{suggestion.label}”
          </p>
          <p className="mt-[5px] text-pretty font-body text-[0.9375rem] text-cocoa-soft">
            Approve it and it joins with 0 votes — your call, house rules
          </p>
        </div>
        <div className="flex flex-none items-center gap-2.5">
          <Button
            type="button"
            disabled={busy}
            className={`min-h-11 bg-teal px-[26px] font-body font-bold text-[0.9375rem] text-cream shadow-press-teal hover:bg-teal-deep ${focusRing}`}
            onClick={onApprove}
          >
            Add it
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            className={`min-h-11 px-[22px] font-body font-bold text-[0.9375rem] ${focusRing}`}
            onClick={onDecline}
          >
            Not this time
          </Button>
        </div>
      </div>
    </section>
  );
}
```

A `section` with an `aria-label` exposes the `region` role the tests query.

- [ ] **Step 4: Implement `creator-poll.tsx`.**

```tsx
"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@tiebreak-app/ui/components/button";
import { useEffect, useRef, useState } from "react";
import { trpc } from "@/utils/trpc";

import { getAvatarUrl, type Tint } from "../../p/[pollId]/vote-helpers";
import {
  PendingSuggestion,
  type PendingSuggestionData,
} from "./pending-suggestion";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";
const BALLOT_HEADING_ID = "ballot-heading";
const RECEIPT_ID = "decline-receipt";

export default function CreatorPoll({ pollId }: { pollId: string }) {
  const poll = useQuery(trpc.polls.getCreatorPoll.queryOptions({ pollId }));
  const moderate = useMutation(trpc.polls.moderateSuggestion.mutationOptions());
  const [status, setStatus] = useState("");
  const [declined, setDeclined] = useState<PendingSuggestionData | null>(null);
  // The id focus should land on once that element exists. A ruling removes the
  // focused card, so the target is chosen here instead of falling to <body>.
  const focusRequest = useRef<string | null>(null);

  useEffect(() => {
    if (!focusRequest.current) return;
    const target = document.getElementById(focusRequest.current);
    if (!target) return;
    target.focus();
    focusRequest.current = null;
  });

  if (poll.isPending) {
    return (
      <main aria-label="Loading poll" className="min-h-full bg-cream px-5 pt-10">
        <div className="mx-auto h-10 max-w-content rounded-full bg-cream-deep" />
      </main>
    );
  }
  if (poll.isError || !poll.data) {
    return (
      <main className="min-h-full bg-cream px-5 pt-16 text-center text-cocoa">
        <h1 className="font-display font-extrabold text-3xl">
          This poll is missing.
        </h1>
        <p className="mt-3 font-body text-cocoa-soft">
          It may belong to another account.
        </p>
      </main>
    );
  }

  const data = poll.data;

  async function rule(
    suggestion: PendingSuggestionData,
    action: "approve" | "decline" | "restore",
  ) {
    try {
      await moderate.mutateAsync({ pollId, optionId: suggestion.id, action });
    } catch {
      setStatus("That didn’t go through. Try again.");
      return;
    }

    if (action === "approve") {
      const next = data.pending.find((item) => item.id !== suggestion.id);
      focusRequest.current = next ? `pending-${next.id}` : BALLOT_HEADING_ID;
      setStatus(`${suggestion.label} added to the ballot with 0 votes`);
    } else if (action === "decline") {
      focusRequest.current = RECEIPT_ID;
      setDeclined(suggestion);
      setStatus("Suggestion declined — nothing changed on the ballot");
    } else {
      focusRequest.current = `pending-${suggestion.id}`;
      setDeclined(null);
      setStatus("Suggestion restored. It is waiting on you again.");
    }
    await poll.refetch();
  }

  return (
    <main className="min-h-full bg-cream px-5 pt-8 pb-16 text-cocoa sm:px-8">
      <div className="mx-auto w-full max-w-content">
        <p className="inline-flex min-h-7 items-center gap-2 rounded-full bg-teal-soft px-3.5 font-display font-extrabold text-teal-deep text-xs uppercase tracking-[0.06em]">
          <span aria-hidden="true" className="size-2 rounded-full bg-teal" />
          {data.status === "open" ? "Voting open" : "Settled"}
        </p>
        <h1 className="mt-4 font-display font-extrabold text-[clamp(2.25rem,5vw,3.25rem)] leading-tight tracking-[-0.02em] [text-shadow:0.04em_0.04em_0_var(--color-butter)]">
          {data.title}
        </h1>

        <section className="mt-8 rounded-[22px] border-[2.5px] border-cocoa bg-card p-6">
          <h2
            id={BALLOT_HEADING_ID}
            tabIndex={-1}
            className={`font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.08em] ${focusRing}`}
          >
            On the ballot
          </h2>
          <ul aria-labelledby={BALLOT_HEADING_ID} className="mt-4 grid gap-4">
            {data.options.map((option) => (
              <li
                key={option.id}
                className="flex flex-wrap items-center gap-x-6 gap-y-2"
              >
                <span className="min-w-0 flex-1 font-body font-extrabold text-[1.0625rem]">
                  {option.label}
                </span>
                {option.suggestedBy ? (
                  <span className="inline-flex items-center gap-2 rounded-full bg-cream-deep py-1 pr-3 pl-1 font-body font-bold text-cocoa text-sm">
                    <span
                      aria-hidden="true"
                      className="size-[22px] rounded-full border-2 border-cocoa bg-center bg-cover"
                      style={{
                        backgroundColor: `#${option.suggestedBy.avatar.tint}`,
                        backgroundImage: `url(${getAvatarUrl(option.suggestedBy.avatar.seed, option.suggestedBy.avatar.tint as Tint)})`,
                      }}
                    />
                    Suggested by {option.suggestedBy.name}
                  </span>
                ) : null}
                <span className="w-[118px] text-right font-body font-bold text-cocoa-soft tabular-nums">
                  {option.voteCount} {option.voteCount === 1 ? "vote" : "votes"}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {data.pending.map((suggestion) => (
          <PendingSuggestion
            key={suggestion.id}
            suggestion={suggestion}
            busy={moderate.isPending}
            onApprove={() => void rule(suggestion, "approve")}
            onDecline={() => void rule(suggestion, "decline")}
          />
        ))}

        {declined ? (
          <div
            id={RECEIPT_ID}
            tabIndex={-1}
            className={`mt-[22px] flex flex-wrap items-center gap-4 rounded-[22px] border-[2.5px] border-cocoa-faint bg-cream-deep px-6 py-4 ${focusRing}`}
          >
            <p className="min-w-60 flex-1 font-body text-[0.9375rem]">
              {declined.suggestedBy.name}’s suggestion declined. Nothing changed
              on the ballot.
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={moderate.isPending}
              className={`min-h-11 px-[22px] font-body font-bold text-[0.9375rem] ${focusRing}`}
              onClick={() => void rule(declined, "restore")}
            >
              Undo
            </Button>
          </div>
        ) : null}

        <p
          role="status"
          className="mt-3 min-h-5 pl-7 font-body font-bold text-sm text-teal"
        >
          {status}
        </p>
      </div>
    </main>
  );
}
```

Check that `max-w-content` exists as a utility for `--content-max-width: 50rem` in `packages/ui/src/styles/globals.css` (the dashboard uses `max-w-page` and `max-w-form` the same way). If it does not, use `max-w-[50rem]`.

- [ ] **Step 5: Implement `page.tsx`.** Read `node_modules/next/dist/docs/` for the current dynamic `params` convention first, then mirror `apps/web/src/app/polls/new/page.tsx` and `apps/web/src/app/p/[pollId]/page.tsx`:

```tsx
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "../../../services";
import CreatorPoll from "./creator-poll";

export const metadata: Metadata = {
  title: "Your poll · Tiebreak",
  description: "See your poll's ballot and rule on suggestions.",
};

export default async function CreatorPollPage({
  params,
}: {
  params: Promise<{ pollId: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  const { pollId } = await params;
  return <CreatorPoll pollId={pollId} />;
}
```

- [ ] **Step 6: Run the tests.** `pnpm --filter web exec vitest run "src/app/polls/[pollId]"`. Expected: PASS, 8 tests.

- [ ] **Step 7: Commit.** `git add "apps/web/src/app/polls/[pollId]" && git commit -m "feat: add the creator poll page with suggestion moderation"`

### Task 9: Dashboard links to the creator page

**Files:**
- Modify: `apps/web/src/app/dashboard/dashboard-view.tsx`, `apps/web/src/app/dashboard/dashboard-view.test.tsx`

- [ ] **Step 1: Write the failing test.** Add to `describe("DashboardView")`:

```tsx
  test("links open polls to their creator page", () => {
    render(<DashboardView data={populated} creatorName="Morgan" />);

    expect(screen.getByRole("link", { name: "View live results" })).toHaveAttribute(
      "href",
      "/polls/pizza-night",
    );
    expect(screen.getByRole("link", { name: "Birthday brunch" })).toHaveAttribute(
      "href",
      "/polls/birthday-brunch",
    );
    expect(
      screen.queryByRole("link", { name: "Meal out: which date works?" }),
    ).not.toBeInTheDocument();
  });
```

- [ ] **Step 2: Run and confirm failure.** `pnpm --filter web exec vitest run src/app/dashboard/dashboard-view.test.tsx`. Expected: FAIL, no link named "View live results".

- [ ] **Step 3: Implement.** Replace the disabled "View live results" `Button` with:

```tsx
                  <Link
                    className={cn(
                      buttonVariants(),
                      "min-h-12 whitespace-nowrap bg-cocoa text-cream shadow-press-cocoa hover:bg-cocoa",
                    )}
                    href={`/polls/${featured.id}`}
                  >
                    View live results
                  </Link>
```

and in `PollCard` render the title of an open card as a link:

```tsx
      <h3 className="font-display font-extrabold text-xl leading-tight">
        {settled ? (
          poll.title
        ) : (
          <Link
            className="underline-offset-4 hover:underline focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2"
            href={`/polls/${poll.id}`}
          >
            {poll.title}
          </Link>
        )}
      </h3>
```

- [ ] **Step 4: Run all web tests.** `pnpm --filter web test`. Expected: PASS.

- [ ] **Step 5: Commit.** `git commit -am "feat: link dashboard polls to the creator page"`

### Task 10: Board, README, and verification

**Files:**
- Modify: `docs/FEATURES.md`, `README.md`

- [ ] **Step 1: Update the board.** In `docs/FEATURES.md` set `Now: **F8 Live race**`, `Next: F9 Close and reveal`, and check the F7 box.

- [ ] **Step 2: Document the choices.** Add a `### Suggest and moderate` section to `README.md` after "Create and share" covering: owner-only moderation and `SEED_CREATOR_EMAIL=<your Google email> pnpm --filter @tiebreak-app/db db:seed`; the `/polls/[pollId]` shell that F8 extends; one pending suggestion per voter enforced by a partial unique index; the inline Undo receipt and why it is not a toast (no time limit, reachable by Tab); guarded single statements because the Neon HTTP driver has no interactive transactions. Follow the `technical-writing` and `unslop` skills.

- [ ] **Step 3: Run every check.**

```bash
pnpm exec biome check .
pnpm check-types
pnpm test
pnpm --filter @tiebreak-app/db exec vitest run
```

Expected: all pass. Paste the output into the PR test plan.

- [ ] **Step 4: Browser pass.** With `pnpm dev` running and the database seeded with `SEED_CREATOR_EMAIL`:
  1. Open `/p/pizza-night` at 375px. Confirm "Just order salads" is not on the ballot. Open "Suggest something else", Tab through the trap, press Escape, confirm focus is back on the trigger. Send "Garlic knots" as Priya. Confirm the waiting line has focus.
  2. Signed in as the owner, open `/dashboard`, follow "View live results" to `/polls/pizza-night`. Confirm two bubbles.
  3. Click "Add it" on salads. Confirm it lists at "0 votes" with "Suggested by Sam", the status line reads the approval, and focus is on the next bubble. Reload `/p/pizza-night` and confirm salads is on the ballot.
  4. Reseed. Click "Not this time" on salads. Confirm the receipt has focus, Tab reaches Undo, Undo restores the bubble with focus on it.
  5. Check the 3px teal focus ring on every control and that no tangerine appears on the creator page.

- [ ] **Step 5: Finish.** Run `deslop` on the branch diff, then `verification-before-completion`, then `requesting-code-review`. Commit the docs: `git commit -am "docs: complete F7 suggest and moderate"`. Then `finishing-a-development-branch` with the pre-chosen option: push and open the PR titled "F7: Suggest and moderate". Do not merge.

---

## Self-Review

- **Spec coverage.** C6 modal, focus trap, Escape, focus return: Task 7. "Suggested by X" copy: Tasks 7 and 8. Pending creator-only: Tasks 4 and 5. C7 Add it and Not this time: Tasks 6 and 8. Joins at 0 votes, shown explicitly: Task 8. Undo: Tasks 6 and 8. Both outcomes announced and deliberate focus: Task 8. Seed owner: Task 3. One pending per voter: Tasks 1, 2 and 4. Dashboard entry: Task 9. Board and README: Task 10.
- **Types.** `insertPendingSuggestion` and `transitionSuggestion` signatures match between Tasks 2, 4 and 6. `getCreatorPoll`'s shape matches `CreatorPollData` in Task 8. `mySuggestion` matches `pendingLabel` in Task 7.
- **Known risk.** Task 2's raw SQL and Task 7's Base UI focus behaviour are written from docs, not yet run. Their tests are the check, and each task says what to consult if they go red.
