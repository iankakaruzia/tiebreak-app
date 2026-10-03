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
  votes: [
    {
      optionId: "pizza",
      voterToken: "t-1",
      voterAvatar: { seed: "Ada", tint: "f8c9b9" },
      castAt: new Date("2026-01-01T12:00:00Z"),
    },
    {
      optionId: "pizza",
      voterToken: "t-2",
      voterAvatar: { seed: "Kai", tint: "f6e0a4" },
      castAt: new Date("2026-01-01T12:05:00Z"),
    },
    {
      optionId: "sushi",
      voterToken: "t-3",
      voterAvatar: { seed: "Noor", tint: "e3d2f2" },
      castAt: new Date("2026-01-01T12:09:00Z"),
    },
  ],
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
    [
      "a label already pending",
      poll,
      { ...input, label: "JUST SALADS" },
      "CONFLICT",
    ],
    [
      "a voter with one pending",
      poll,
      { ...input, voterToken: "t-sam" },
      "CONFLICT",
    ],
    ["a blank label", poll, { ...input, label: "   " }, "BAD_REQUEST"],
    [
      "a label over 80 characters",
      poll,
      { ...input, label: "x".repeat(81) },
      "BAD_REQUEST",
    ],
    ["a blank name", poll, { ...input, voterName: " " }, "BAD_REQUEST"],
    [
      "a name over 60 characters",
      poll,
      { ...input, voterName: "x".repeat(61) },
      "BAD_REQUEST",
    ],
    [
      "an avatar seed over 60 characters",
      poll,
      { ...input, voterAvatar: { seed: "x".repeat(61), tint: "f8c9b9" } },
      "BAD_REQUEST",
    ],
    [
      "an avatar tint over 16 characters",
      poll,
      { ...input, voterAvatar: { seed: "Priya", tint: "f".repeat(17) } },
      "BAD_REQUEST",
    ],
  ])("rejects %s", async (_case, row, value, code) => {
    await expect(
      callerFor(row, null).polls.suggest(value),
    ).rejects.toMatchObject({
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
    await expect(
      callerFor(poll, null).polls.suggest(input),
    ).rejects.toMatchObject({
      code: "CONFLICT",
    });

    writes.insertPendingSuggestion.mockRejectedValue({
      cause: { code: "23505" },
    });
    await expect(
      callerFor(poll, null).polls.suggest(input),
    ).rejects.toMatchObject({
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
    expect(mine.poll.options.map((item) => item.id)).toEqual([
      "pizza",
      "sushi",
    ]);
  });
});
describe("polls.getCreatorPoll", () => {
  test("returns the race and who has voted, never who voted for what", async () => {
    const result = await callerFor().polls.getCreatorPoll({ pollId: "poll-1" });

    expect(result.race).toMatchObject({
      totalVoters: 3,
      lead: {
        kind: "single",
        aheadBy: 1,
        option: { id: "pizza", votes: 2 },
      },
      pack: [{ id: "sushi", votes: 1, suggestedBy: { name: "Lee" } }],
    });
    expect(result.crew).toEqual({
      count: 3,
      recent: [
        { seed: "Noor", tint: "e3d2f2" },
        { seed: "Kai", tint: "f6e0a4" },
        { seed: "Ada", tint: "f8c9b9" },
      ],
      lastCastAt: "2026-01-01T12:09:00.000Z",
    });
    expect(JSON.stringify(result)).not.toMatch(/t-1|t-2|t-3|voterToken/);
  });

  test("returns the ballot with derived counts and the pending list", async () => {
    await expect(
      callerFor().polls.getCreatorPoll({ pollId: "poll-1" }),
    ).resolves.toMatchObject({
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
      callerFor({
        ...poll,
        closesAt: new Date(Date.now() - 1000),
      }).polls.getCreatorPoll({
        pollId: "poll-1",
      }),
    ).resolves.toMatchObject({ status: "settled" });
  });

  test.each([
    ["a signed-out visitor", poll, null, "UNAUTHORIZED"],
    ["another creator", poll, "user-7", "NOT_FOUND"],
    [
      "an unowned fixture poll",
      { ...poll, creatorId: null },
      "user-42",
      "NOT_FOUND",
    ],
    ["a missing poll", null, "user-42", "NOT_FOUND"],
  ])("hides the poll from %s", async (_case, row, userId, code) => {
    await expect(
      callerFor(row, userId).polls.getCreatorPoll({ pollId: "poll-1" }),
    ).rejects.toMatchObject({ code });
  });
});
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
  ] as const)(
    "%s rejects a suggestion in the wrong state",
    async (action, optionId) => {
      await expect(rule(action, optionId)).rejects.toMatchObject({
        code: "CONFLICT",
      });
      expect(writes.transitionSuggestion).not.toHaveBeenCalled();
    },
  );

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
    await expect(rule("approve", "salads")).rejects.toMatchObject({
      code: "CONFLICT",
    });

    writes.transitionSuggestion.mockRejectedValue({ cause: { code: "23505" } });
    await expect(rule("restore", "kebab")).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  test.each([
    ["a signed-out visitor", "salads", poll, null, "UNAUTHORIZED"],
    ["another creator", "salads", poll, "user-7", "NOT_FOUND"],
    ["a creator option", "pizza", poll, "user-42", "NOT_FOUND"],
    ["an unknown option", "nope", poll, "user-42", "NOT_FOUND"],
  ] as const)("rejects %s", async (_case, optionId, row, userId, code) => {
    await expect(rule("approve", optionId, row, userId)).rejects.toMatchObject({
      code,
    });
    expect(writes.transitionSuggestion).not.toHaveBeenCalled();
  });
});
