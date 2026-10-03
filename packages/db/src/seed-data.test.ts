import { describe, expect, it } from "vitest";

import { buildSeedRows } from "./seed-data";

describe("sample poll seed data", () => {
  it("maps the fixture and preserves its edge cases", () => {
    const rows = buildSeedRows(new Date("2026-09-17T15:00:00Z"));

    expect(rows.polls).toHaveLength(5);
    expect(rows.options).toHaveLength(17);
    expect(rows.votes).toHaveLength(32);

    const pizza = rows.polls.find((poll) => poll.id === "pizza-night");
    expect(pizza?.closesAt).toEqual(new Date("2026-09-17T18:00:00Z"));
    expect(pizza?.creatorName).toBe("Morgan");

    const salads = rows.options.find((option) => option.id === "salads");
    expect(salads?.suggestionStatus).toBe("pending");
    expect(rows.votes.some((vote) => vote.optionId === "salads")).toBe(false);

    const brunch = rows.polls.find((poll) => poll.id === "birthday-brunch");
    expect(brunch?.type).toBe("multi");
    expect(brunch?.maxChoices).toBe(2);
    expect(
      rows.votes.filter((vote) => vote.pollId === "birthday-brunch"),
    ).toHaveLength(0);
  });

  it("shifts every fixture timestamp by one shared offset", () => {
    const rows = buildSeedRows(new Date("2026-09-18T15:00:00Z"));
    const meal = rows.polls.find((poll) => poll.id === "meal-out");
    const vote = rows.votes.find((item) => item.id === "meal-out-vote-1");

    expect(meal?.createdAt).toEqual(new Date("2026-09-11T10:00:00Z"));
    expect(meal?.closesAt).toEqual(new Date("2026-09-14T09:00:00Z"));
    expect(meal?.settledAt).toEqual(new Date("2026-09-13T17:30:00Z"));
    expect(vote?.castAt).toEqual(new Date("2026-09-11T10:22:00Z"));
  });

  it("assigns every fixture poll to the adopting creator", () => {
    const now = new Date("2026-09-17T15:00:00Z");

    expect(
      buildSeedRows(now, "user-42").polls.every(
        (poll) => poll.creatorId === "user-42",
      ),
    ).toBe(true);
    expect(
      buildSeedRows(now).polls.every((poll) => poll.creatorId === null),
    ).toBe(true);
  });
});
