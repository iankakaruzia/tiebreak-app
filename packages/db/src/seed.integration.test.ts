import "varlock/auto-load";

import { count, eq, inArray } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { createDb } from "./index";
import { options, polls, votes } from "./schema/polls";
import { seed } from "./seed";

describe("seeded poll dataset", () => {
  it("contains Morgan's five polls and all fixture edge cases", async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL is required for the seed integration test");
    }

    const seedTime = new Date("2026-09-17T15:00:00Z");
    await seed(seedTime);
    await seed(seedTime);

    const db = createDb({ DATABASE_URL: databaseUrl });
    const pollRows = await db.select().from(polls);
    const optionRows = await db.select().from(options);
    const voteRows = await db.select().from(votes);
    const fixturePollIds = [
      "pizza-night",
      "friday-film-club",
      "meal-out",
      "lake-weekend",
      "birthday-brunch",
    ];
    const fixturePollRows = pollRows.filter((poll) =>
      fixturePollIds.includes(poll.id),
    );
    const fixtureOptionRows = optionRows.filter((option) =>
      fixturePollIds.includes(option.pollId),
    );
    const fixtureVoteRows = voteRows.filter((vote) =>
      fixturePollIds.includes(vote.pollId),
    );

    const defaultPizza = fixturePollRows.find(
      (poll) => poll.id === "pizza-night",
    );
    expect(defaultPizza?.closesAt).toEqual(new Date("2026-09-17T18:00:00Z"));

    expect(fixturePollRows).toHaveLength(5);
    expect(fixturePollRows.every((poll) => poll.creatorName === "Morgan")).toBe(
      true,
    );
    expect(fixtureOptionRows).toHaveLength(17);
    expect(fixtureVoteRows).toHaveLength(32);

    const pizzaOptions = fixtureOptionRows.filter(
      (option) => option.pollId === "pizza-night",
    );
    expect(
      pizzaOptions.filter((option) => option.suggestionStatus !== "pending"),
    ).toHaveLength(4);
    expect(
      pizzaOptions.filter((option) => option.suggestionStatus === "pending"),
    ).toHaveLength(1);
    expect(fixtureVoteRows.some((vote) => vote.optionId === "salads")).toBe(
      false,
    );

    const filmCounts = await db
      .select({ optionId: votes.optionId, total: count() })
      .from(votes)
      .where(eq(votes.pollId, "friday-film-club"))
      .groupBy(votes.optionId);
    expect(filmCounts.find((row) => row.optionId === "heat")?.total).toBe(2);
    expect(filmCounts.find((row) => row.optionId === "eeaao")?.total).toBe(2);

    const meal = fixturePollRows.find((poll) => poll.id === "meal-out");
    expect(meal?.status).toBe("settled");
    expect(meal?.settledAt?.getTime()).toBeLessThan(
      meal?.closesAt.getTime() ?? 0,
    );

    const lake = fixturePollRows.find((poll) => poll.id === "lake-weekend");
    expect(lake?.settledAt?.getTime()).toBe(lake?.closesAt.getTime());

    const brunch = fixturePollRows.find(
      (poll) => poll.id === "birthday-brunch",
    );
    expect(brunch?.status).toBe("open");
    expect(brunch?.type).toBe("multi");
    expect(brunch?.maxChoices).toBe(2);
    expect(
      await db
        .select({ total: count() })
        .from(votes)
        .where(eq(votes.pollId, "birthday-brunch")),
    ).toEqual([{ total: 0 }]);

    await db.delete(polls).where(eq(polls.id, "seed-preservation-test"));
    try {
      await db.insert(polls).values({
        id: "seed-preservation-test",
        creatorId: null,
        creatorName: "Test creator",
        creatorAvatar: { seed: "Test creator", tint: "cbe2d8" },
        title: "Creator poll",
        type: "single",
        maxChoices: 1,
        suggestionsEnabled: false,
        status: "open",
        createdAt: seedTime,
        closesAt: new Date("2026-09-17T18:00:00Z"),
        settledAt: null,
        shareUrl: "tiebreak.test/p/seed-preservation-test",
      });
      await seed(seedTime);
      expect(
        await db
          .select({ id: polls.id })
          .from(polls)
          .where(eq(polls.id, "seed-preservation-test")),
      ).toEqual([{ id: "seed-preservation-test" }]);
    } finally {
      await db.delete(polls).where(eq(polls.id, "seed-preservation-test"));
    }

    await expect(
      db.insert(votes).values({
        id: "duplicate-token-test",
        pollId: "pizza-night",
        optionId: "detroit",
        voterName: "Test voter",
        voterAvatar: { seed: "Test voter", tint: "cbe2d8" },
        voterToken: "vt-priya-01",
        castAt: new Date("2026-09-17T15:00:00Z"),
      }),
    ).rejects.toThrow();

    await expect(
      db.insert(votes).values({
        id: "cross-poll-option-test",
        pollId: "pizza-night",
        optionId: "jaws",
        voterName: "Test voter",
        voterAvatar: { seed: "Test voter", tint: "cbe2d8" },
        voterToken: "vt-cross-poll-01",
        castAt: new Date("2026-09-17T15:00:00Z"),
      }),
    ).rejects.toThrow();

    await expect(
      db.insert(options).values({
        id: "invalid-suggestion-test",
        pollId: "pizza-night",
        label: "Invalid creator suggestion",
        source: "creator",
        displayOrder: 99,
        suggestionStatus: "pending",
        suggestedByName: null,
        suggestedByAvatar: null,
      }),
    ).rejects.toThrow();

    const multiChoiceVoteIds = [
      "multi-choice-selection-1",
      "multi-choice-selection-2",
    ] as const;
    try {
      await db.insert(votes).values([
        {
          id: multiChoiceVoteIds[0],
          pollId: "birthday-brunch",
          optionId: "marlowe",
          voterName: "Multi voter",
          voterAvatar: { seed: "Multi voter", tint: "cbe2d8" },
          voterToken: "vt-multi-choice-01",
          castAt: seedTime,
        },
        {
          id: multiChoiceVoteIds[1],
          pollId: "birthday-brunch",
          optionId: "francas",
          voterName: "Multi voter",
          voterAvatar: { seed: "Multi voter", tint: "cbe2d8" },
          voterToken: "vt-multi-choice-01",
          castAt: seedTime,
        },
      ]);
      expect(
        await db
          .select({ total: count() })
          .from(votes)
          .where(inArray(votes.id, multiChoiceVoteIds)),
      ).toEqual([{ total: 2 }]);
    } finally {
      await db.delete(votes).where(inArray(votes.id, multiChoiceVoteIds));
    }
  }, 15_000);

  it("refuses to adopt the fixture polls for an email with no account", async () => {
    await expect(
      seed(new Date("2026-09-17T15:00:00Z"), "nobody@tiebreak.test"),
    ).rejects.toThrow("nobody@tiebreak.test has no account");
  });
});
