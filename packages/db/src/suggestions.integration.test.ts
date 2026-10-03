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
