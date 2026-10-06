import { TRPCError } from "@trpc/server";
import { beforeEach, describe, expect, test, vi } from "vitest";

const writes = vi.hoisted(() => ({
  insertPollWithOptions: vi.fn(),
  insertVote: vi.fn(),
  settlePollIfDue: vi.fn(),
  endPoll: vi.fn(),
  reopenPoll: vi.fn(),
}));
vi.mock("@tiebreak-app/db/poll-writes", () => writes);

import { appRouter } from "./routers/index";

const futureClosesAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

const validInput = {
  title: "Friday dinner",
  options: ["Pizza", "Tacos"],
  closesAt: futureClosesAt,
  type: "single" as const,
  maxChoices: 1,
  suggestionsEnabled: true,
};

type CreatePollInput = {
  title: string;
  options: string[];
  closesAt: string;
  type: "single" | "multi";
  maxChoices: number;
  suggestionsEnabled: boolean;
};

function createContext(overrides: Record<string, unknown> = {}) {
  return {
    auth: null,
    origin: "https://tiebreak.example",
    session: {
      user: { id: "user-42", name: "Morgan", image: null },
    },
    db: {
      transaction: vi.fn(),
    },
    ...overrides,
  } as never;
}

const votePagePoll = {
  id: "poll-1",
  creatorId: "user-42",
  creatorName: "Morgan",
  creatorAvatar: { seed: "Morgan", tint: "cbe2d8" },
  title: "Friday dinner",
  type: "single" as const,
  maxChoices: 1,
  suggestionsEnabled: true,
  status: "open" as const,
  closesAt: new Date(Date.now() + 60 * 60 * 1000),
  options: [
    {
      id: "option-1",
      pollId: "poll-1",
      label: "Pizza",
      source: "creator" as const,
      displayOrder: 0,
      suggestionStatus: null,
      suggestedByName: null,
      suggestedByAvatar: null,
    },
    {
      id: "option-2",
      pollId: "poll-1",
      label: "Tacos",
      source: "suggestion" as const,
      displayOrder: 1,
      suggestionStatus: "pending" as const,
      suggestedByName: "Sam",
      suggestedByAvatar: { seed: "Sam", tint: "f5c2a3" },
    },
    {
      id: "option-3",
      pollId: "poll-1",
      label: "Sushi",
      source: "suggestion" as const,
      displayOrder: 2,
      suggestionStatus: "approved" as const,
      suggestedByName: "Lee",
      suggestedByAvatar: { seed: "Lee", tint: "cba6f7" },
    },
  ],
  votes: [] as Array<{
    optionId: string;
    voterToken: string;
    voterName: string;
    voterAvatar: { seed: string; tint: string };
  }>,
};

const castVotes = [
  {
    optionId: "option-1",
    voterToken: "t-ada",
    voterName: "Ada",
    voterAvatar: { seed: "Ada", tint: "f8c9b9" },
  },
  {
    optionId: "option-3",
    voterToken: "t-kai",
    voterName: "Kai",
    voterAvatar: { seed: "Kai", tint: "f6e0a4" },
  },
  {
    optionId: "option-1",
    voterToken: "t-me",
    voterName: "Sam",
    voterAvatar: { seed: "Sam", tint: "cbe2d8" },
  },
];

function createVoteContext({
  poll = votePagePoll,
  existingVote = undefined,
  session,
  transaction = vi.fn(async (callback: (tx: never) => unknown) =>
    callback({
      execute: vi.fn(),
      query: {
        polls: { findFirst: vi.fn().mockResolvedValue(poll) },
        votes: { findFirst: vi.fn().mockResolvedValue(existingVote) },
      },
      insert: vi.fn(() => ({ values: vi.fn() })),
    } as never),
  ),
}: {
  poll?: typeof votePagePoll | null;
  existingVote?: { id: string };
  session?: { user: { id: string; name: string; image: null } };
  transaction?: ReturnType<typeof vi.fn>;
} = {}) {
  return createContext({
    db: {
      query: {
        polls: { findFirst: vi.fn().mockResolvedValue(poll) },
        votes: { findFirst: vi.fn().mockResolvedValue(existingVote) },
      },
      transaction,
    },
    ...(session ? { session } : {}),
  });
}

beforeEach(() => {
  writes.insertPollWithOptions.mockReset().mockResolvedValue(undefined);
  writes.insertVote.mockReset().mockResolvedValue(true);
  writes.settlePollIfDue.mockReset().mockResolvedValue(false);
  writes.endPoll.mockReset().mockResolvedValue(true);
  writes.reopenPoll.mockReset().mockResolvedValue(true);
});

describe("polls.create", () => {
  test("rejects unauthenticated creators", async () => {
    const caller = appRouter.createCaller(createContext({ session: null }));

    await expect(caller.polls.create(validInput)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  test.each([
    ["blank title", { title: "   " }],
    ["too few options", { options: ["Pizza"] }],
    ["duplicate options", { options: ["Pizza", "pizza"] }],
    ["past closing time", { closesAt: "2020-01-01T00:00:00.000Z" }],
  ] satisfies [string, Partial<CreatePollInput>][])(
    "rejects %s",
    async (_caseName, change) => {
      const caller = appRouter.createCaller(createContext());

      await expect(
        caller.polls.create({ ...validInput, ...change }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    },
  );

  test.each([
    ["single polls with more than one choice", { maxChoices: 2 }],
    ["multi polls with only one choice", { type: "multi", maxChoices: 1 }],
    [
      "multi polls with fewer than one choice",
      { type: "multi", maxChoices: 0 },
    ],
    ["multi polls above the option count", { type: "multi", maxChoices: 3 }],
  ] satisfies [string, Partial<CreatePollInput>][])(
    "rejects %s",
    async (_caseName, change) => {
      const caller = appRouter.createCaller(createContext());

      await expect(
        caller.polls.create({ ...validInput, ...change }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    },
  );

  test("persists the poll and its creator options in one write", async () => {
    const caller = appRouter.createCaller(createContext());

    const result = await caller.polls.create(validInput);

    expect(result).toMatchObject({
      title: validInput.title,
      shareUrl: expect.stringMatching(
        /^https:\/\/tiebreak\.example\/p\/[0-9a-f-]{36}$/,
      ),
      closesAt: validInput.closesAt,
    });
    expect(result.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(writes.insertPollWithOptions).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      expect.objectContaining({
        id: result.id,
        creatorId: "user-42",
        creatorName: "Morgan",
        creatorAvatar: { seed: "Morgan", tint: "cbe2d8" },
        title: validInput.title,
        type: "single",
        maxChoices: 1,
        suggestionsEnabled: true,
        status: "open",
        settledAt: null,
        shareUrl: result.shareUrl,
      }),
      [
        expect.objectContaining({
          pollId: result.id,
          label: "Pizza",
          source: "creator",
          displayOrder: 0,
        }),
        expect.objectContaining({
          pollId: result.id,
          label: "Tacos",
          source: "creator",
          displayOrder: 1,
        }),
      ],
    );
  });

  test("exposes validation failures as tRPC errors", async () => {
    const caller = appRouter.createCaller(createContext());

    const error = await caller.polls
      .create({
        ...validInput,
        options: ["Pizza"],
      })
      .catch((value) => value);

    expect(error).toBeInstanceOf(TRPCError);
  });
});

describe("polls.getVotePage", () => {
  test("returns public poll metadata and approved ballot options", async () => {
    const caller = appRouter.createCaller(createVoteContext());

    await expect(
      caller.polls.getVotePage({ pollId: "poll-1", voterToken: "token-1" }),
    ).resolves.toEqual({
      poll: expect.objectContaining({
        id: "poll-1",
        title: "Friday dinner",
        status: "open",
        options: [
          expect.objectContaining({ id: "option-1", label: "Pizza" }),
          expect.objectContaining({ id: "option-3", label: "Sushi" }),
        ],
      }),
      alreadyVoted: false,
      mySuggestion: null,
      race: null,
      reveal: null,
      me: null,
    });
  });

  test("returns NOT_FOUND when the poll does not exist", async () => {
    const caller = appRouter.createCaller(createVoteContext({ poll: null }));

    await expect(
      caller.polls.getVotePage({ pollId: "missing", voterToken: "token-1" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  test("shows no counts to someone who has not voted", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({ poll: { ...votePagePoll, votes: castVotes } }),
    );

    const page = await caller.polls.getVotePage({
      pollId: "poll-1",
      voterToken: "t-new",
    });

    expect(page.alreadyVoted).toBe(false);
    expect(page.race).toBeNull();
    expect(page.me).toBeNull();
    expect(JSON.stringify(page)).not.toMatch(/Ada|Kai|t-ada|"votes"/);
  });

  test("shows a voter the race and their own choice, and nobody else's", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({ poll: { ...votePagePoll, votes: castVotes } }),
    );

    const page = await caller.polls.getVotePage({
      pollId: "poll-1",
      voterToken: "t-me",
    });

    expect(page.alreadyVoted).toBe(true);
    expect(page.me).toEqual({
      name: "Sam",
      avatar: { seed: "Sam", tint: "cbe2d8" },
      choiceIds: ["option-1"],
    });
    expect(page.race).toMatchObject({
      totalVoters: 3,
      lead: {
        kind: "single",
        aheadBy: 1,
        option: { id: "option-1", votes: 2, mine: true },
      },
    });
    expect(JSON.stringify(page)).not.toMatch(/Ada|Kai|t-ada|t-kai|t-me/);
  });

  test("reveals settled attribution and a distinct result payload", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({
        poll: {
          ...votePagePoll,
          status: "settled",
          settledAt: new Date("2026-10-05T19:00:00.000Z"),
          shareUrl: "https://tiebreak.example/p/poll-1",
          votes: castVotes,
        } as never,
      }),
    );

    const page = await caller.polls.getVotePage({
      pollId: "poll-1",
      voterToken: "t-me",
    });

    expect(page.reveal).toMatchObject({
      result: {
        kind: "winner",
        option: {
          id: "option-1",
          voters: [{ name: "Ada" }, { name: "You" }],
        },
      },
      copyResult:
        "Friday dinner → Pizza wins with 2 of 3 votes. https://tiebreak.example/p/poll-1",
      copyLink: "https://tiebreak.example/p/poll-1",
    });
  });

  test("keeps settled attribution out of an open response", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({ poll: { ...votePagePoll, votes: castVotes } }),
    );

    const page = await caller.polls.getVotePage({
      pollId: "poll-1",
      voterToken: "t-me",
    });

    expect(page.reveal).toBeNull();
    expect(JSON.stringify(page)).not.toMatch(/Ada|Kai/);
  });

  test("reports an expired open poll as settled", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({
        poll: { ...votePagePoll, closesAt: new Date(Date.now() - 1_000) },
      }),
    );

    await expect(
      caller.polls.getVotePage({ pollId: "poll-1", voterToken: "token-1" }),
    ).resolves.toMatchObject({ poll: { status: "settled" } });
    expect(writes.settlePollIfDue).toHaveBeenCalledWith(
      expect.anything(),
      "poll-1",
    );
  });
});

describe("polls.close and polls.reopen", () => {
  test("lets the owner end an open poll", async () => {
    const caller = appRouter.createCaller(createVoteContext());

    await expect(caller.polls.endVoting({ pollId: "poll-1" })).resolves.toEqual(
      { pollId: "poll-1", status: "settled" },
    );
    expect(writes.endPoll).toHaveBeenCalledWith(expect.anything(), "poll-1");
  });

  test("does not let another creator end the poll", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({
        session: { user: { id: "other", name: "Other", image: null } },
      }),
    );

    await expect(
      caller.polls.endVoting({ pollId: "poll-1" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(writes.endPoll).not.toHaveBeenCalled();
  });

  test("reopens a settled poll with a future closing time", async () => {
    const closesAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const caller = appRouter.createCaller(
      createVoteContext({
        poll: {
          ...votePagePoll,
          status: "settled",
          settledAt: new Date(),
        } as never,
      }),
    );

    await expect(
      caller.polls.reopenVoting({
        pollId: "poll-1",
        closesAt: closesAt.toISOString(),
      }),
    ).resolves.toEqual({
      pollId: "poll-1",
      status: "open",
      closesAt: closesAt.toISOString(),
    });
    expect(writes.reopenPoll).toHaveBeenCalledWith(
      expect.anything(),
      "poll-1",
      closesAt,
    );
  });

  test("rejects a reopen deadline in the past", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({
        poll: {
          ...votePagePoll,
          status: "settled",
          settledAt: new Date(),
        } as never,
      }),
    );

    await expect(
      caller.polls.reopenVoting({
        pollId: "poll-1",
        closesAt: "2020-01-01T00:00:00.000Z",
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(writes.reopenPoll).not.toHaveBeenCalled();
  });
});

describe("polls.castVote", () => {
  const validVote = {
    pollId: "poll-1",
    optionId: "option-1",
    voterName: "  Alex  ",
    voterAvatar: { seed: "Alex", tint: "cba6f7" },
    voterToken: "token-1",
  };

  test("casts a trimmed vote and returns the poll and generated vote IDs", async () => {
    const caller = appRouter.createCaller(createVoteContext());

    const result = await caller.polls.castVote(validVote);

    expect(result).toEqual({
      pollId: "poll-1",
      voteId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
    expect(writes.insertVote).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      {
        id: result.voteId,
        pollId: "poll-1",
        optionId: "option-1",
        voterName: "Alex",
        voterAvatar: validVote.voterAvatar,
        voterToken: "token-1",
      },
    );
  });

  test("rejects a missing poll", async () => {
    const caller = appRouter.createCaller(createVoteContext({ poll: null }));

    await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(writes.insertVote).not.toHaveBeenCalled();
  });

  test("rejects an option that is not ballot-visible", async () => {
    const caller = appRouter.createCaller(createVoteContext());

    await expect(
      caller.polls.castVote({ ...validVote, optionId: "option-2" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(writes.insertVote).not.toHaveBeenCalled();
  });

  test.each([
    ["a settled poll", { status: "settled", settledAt: new Date() }],
    ["a poll past its deadline", { closesAt: new Date(Date.now() - 1_000) }],
  ])("rejects %s", async (_caseName, change) => {
    const caller = appRouter.createCaller(
      createVoteContext({ poll: { ...votePagePoll, ...change } as never }),
    );

    await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Poll is closed",
    });
    expect(writes.insertVote).not.toHaveBeenCalled();
  });

  test("rejects a second vote from the same poll-scoped token", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({ existingVote: { id: "vote-1" } }),
    );

    await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Vote already cast",
    });
    expect(writes.insertVote).not.toHaveBeenCalled();
  });

  test("reports a conflict when the guarded write finds the poll changed", async () => {
    writes.insertVote.mockResolvedValue(false);
    const caller = appRouter.createCaller(createVoteContext());

    await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  test.each([
    ["a", { code: "23505" }],
    ["a wrapped", { cause: { code: "23505" } }],
  ])(
    "maps %s database uniqueness violation to CONFLICT",
    async (_name, error) => {
      writes.insertVote.mockRejectedValue(error);
      const caller = appRouter.createCaller(createVoteContext());

      await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
        code: "CONFLICT",
        message: "Vote already cast",
      });
    },
  );
});
