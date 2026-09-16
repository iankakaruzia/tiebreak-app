import "varlock/auto-load";

import { count, eq } from "drizzle-orm";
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

    await seed();
    await seed();

    const db = createDb({ DATABASE_URL: databaseUrl });
    const pollRows = await db.select().from(polls);
    const optionRows = await db.select().from(options);
    const voteRows = await db.select().from(votes);
    const defaultPizza = pollRows.find((poll) => poll.id === "pizza-night");
    const now = new Date();
    expect(defaultPizza?.status).toBe("open");
    expect(defaultPizza?.closesAt.getTime()).toBeGreaterThan(now.getTime());
    expect(defaultPizza?.closesAt.toISOString().slice(0, 10)).toBe(
      now.toISOString().slice(0, 10),
    );

    expect(pollRows).toHaveLength(5);
    expect(pollRows.every((poll) => poll.creatorName === "Morgan")).toBe(true);
    expect(optionRows).toHaveLength(17);
    expect(voteRows).toHaveLength(32);

    const pizzaOptions = optionRows.filter(
      (option) => option.pollId === "pizza-night",
    );
    expect(
      pizzaOptions.filter((option) => option.suggestionStatus !== "pending"),
    ).toHaveLength(4);
    expect(
      pizzaOptions.filter((option) => option.suggestionStatus === "pending"),
    ).toHaveLength(1);
    expect(voteRows.some((vote) => vote.optionId === "salads")).toBe(false);

    const filmCounts = await db
      .select({ optionId: votes.optionId, total: count() })
      .from(votes)
      .where(eq(votes.pollId, "friday-film-club"))
      .groupBy(votes.optionId);
    expect(filmCounts.find((row) => row.optionId === "heat")?.total).toBe(2);
    expect(filmCounts.find((row) => row.optionId === "eeaao")?.total).toBe(2);

    const meal = pollRows.find((poll) => poll.id === "meal-out");
    expect(meal?.status).toBe("settled");
    expect(meal?.settledAt?.getTime()).toBeLessThan(
      meal?.closesAt.getTime() ?? 0,
    );

    const lake = pollRows.find((poll) => poll.id === "lake-weekend");
    expect(lake?.settledAt?.getTime()).toBe(lake?.closesAt.getTime());

    const brunch = pollRows.find((poll) => poll.id === "birthday-brunch");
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
      createdAt: new Date("2026-09-17T15:00:00Z"),
      closesAt: new Date("2026-09-17T18:00:00Z"),
      settledAt: null,
      shareUrl: "tiebreak.test/p/seed-preservation-test",
    });
    await seed(new Date("2026-09-17T15:00:00Z"));
    expect(
      await db
        .select({ id: polls.id })
        .from(polls)
        .where(eq(polls.id, "seed-preservation-test")),
    ).toEqual([{ id: "seed-preservation-test" }]);
    await db.delete(polls).where(eq(polls.id, "seed-preservation-test"));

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
  });
});
