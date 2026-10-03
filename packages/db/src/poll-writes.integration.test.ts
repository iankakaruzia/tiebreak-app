import "varlock/auto-load";

import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createDb } from "./index";
import { insertPollWithOptions, insertVote } from "./poll-writes";
import { options, polls, votes } from "./schema/polls";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for the poll writes test");
}
const db = createDb({ DATABASE_URL: databaseUrl });
const pollId = "poll-writes-test";
const avatar = { seed: "Sam", tint: "f6e0a4" };

const poll = (change: Partial<typeof polls.$inferInsert> = {}) => ({
  id: pollId,
  creatorId: null,
  creatorName: "Morgan",
  creatorAvatar: { seed: "Morgan", tint: "cbe2d8" },
  title: "Poll writes test",
  type: "single" as const,
  maxChoices: 1,
  suggestionsEnabled: true,
  status: "open" as const,
  createdAt: new Date(),
  closesAt: new Date(Date.now() + 60 * 60 * 1000),
  settledAt: null,
  shareUrl: "tiebreak.test/p/poll-writes",
  ...change,
});

const pizza = {
  id: `${pollId}-pizza`,
  pollId,
  label: "Pizza",
  source: "creator" as const,
  displayOrder: 0,
};
const tacos = {
  id: `${pollId}-tacos`,
  pollId,
  label: "Tacos",
  source: "creator" as const,
  displayOrder: 1,
};
const ballot = [pizza, tacos];

const vote = (id: string, option: string, voterToken: string) => ({
  id: `${pollId}-${id}`,
  pollId,
  optionId: `${pollId}-${option}`,
  voterName: "Sam",
  voterAvatar: avatar,
  voterToken,
});

const votesCast = () => db.select().from(votes).where(eq(votes.pollId, pollId));
const clear = () => db.delete(polls).where(eq(polls.id, pollId));

describe("poll writes on the HTTP driver", () => {
  beforeEach(clear);
  afterAll(clear);

  it("creates a poll and its options together", async () => {
    await insertPollWithOptions(db, poll(), ballot);

    const saved = await db
      .select({ label: options.label })
      .from(options)
      .where(eq(options.pollId, pollId))
      .orderBy(options.displayOrder);
    expect(saved).toEqual([{ label: "Pizza" }, { label: "Tacos" }]);
  });

  it("creates nothing when the options cannot be saved", async () => {
    await expect(
      insertPollWithOptions(db, poll(), [
        ...ballot,
        { ...pizza, label: "Duplicate id" },
      ]),
    ).rejects.toThrow();

    expect(await db.select().from(polls).where(eq(polls.id, pollId))).toEqual(
      [],
    );
  });

  it("casts one vote for an option on an open ballot", async () => {
    await insertPollWithOptions(db, poll(), ballot);

    await expect(insertVote(db, vote("v1", "pizza", "t-sam"))).resolves.toBe(
      true,
    );
    expect(await votesCast()).toMatchObject([
      { optionId: `${pollId}-pizza`, voterToken: "t-sam", voterName: "Sam" },
    ]);
  });

  it("refuses a second vote from the same voter, on any option", async () => {
    await insertPollWithOptions(db, poll(), ballot);
    await insertVote(db, vote("v1", "pizza", "t-sam"));

    await expect(insertVote(db, vote("v2", "tacos", "t-sam"))).resolves.toBe(
      false,
    );
    expect(await votesCast()).toHaveLength(1);
  });

  it("lets only one of a voter's simultaneous casts land", async () => {
    await insertPollWithOptions(db, poll(), ballot);

    const landed = await Promise.all(
      Array.from({ length: 24 }, (_, index) =>
        insertVote(
          db,
          vote(`race-${index}`, index % 2 ? "pizza" : "tacos", "t-sam"),
        ),
      ),
    );

    expect(landed.filter(Boolean)).toHaveLength(1);
    expect(await votesCast()).toHaveLength(1);
  });

  it("refuses a vote once the poll has closed or settled", async () => {
    await insertPollWithOptions(
      db,
      poll({ closesAt: new Date(Date.now() - 1000) }),
      ballot,
    );
    await expect(insertVote(db, vote("v1", "pizza", "t-sam"))).resolves.toBe(
      false,
    );

    await clear();
    await insertPollWithOptions(
      db,
      poll({ status: "settled", settledAt: new Date() }),
      ballot,
    );
    await expect(insertVote(db, vote("v1", "pizza", "t-sam"))).resolves.toBe(
      false,
    );
    expect(await votesCast()).toEqual([]);
  });

  it("refuses a vote for an option that is not on the ballot", async () => {
    await insertPollWithOptions(db, poll(), [
      ...ballot,
      {
        id: `${pollId}-salads`,
        pollId,
        label: "Salads",
        source: "suggestion" as const,
        displayOrder: 2,
        suggestionStatus: "pending" as const,
        suggestedByName: "Sam",
        suggestedByAvatar: avatar,
        suggestedByToken: "t-sam",
      },
    ]);

    await expect(insertVote(db, vote("v1", "salads", "t-sam"))).resolves.toBe(
      false,
    );
    await expect(insertVote(db, vote("v2", "nowhere", "t-sam"))).resolves.toBe(
      false,
    );
  });
});
