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

    await seed(new Date("2026-09-17T15:00:00Z"));
    await seed(new Date("2026-09-17T15:00:00Z"));

    const db = createDb({ DATABASE_URL: databaseUrl });
    const pollRows = await db.select().from(polls);
    const optionRows = await db.select().from(options);
    const voteRows = await db.select().from(votes);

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
  });
});
