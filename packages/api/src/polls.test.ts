import { TRPCError } from "@trpc/server";
import { describe, expect, test, vi } from "vitest";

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
};

function createVoteContext({
  poll = votePagePoll,
  existingVote = undefined,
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
  });
}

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

  test("persists the poll and creator options in one transaction", async () => {
    const insertPoll = vi.fn(() => ({ values: vi.fn() }));
    const insertOption = vi.fn(() => ({ values: vi.fn() }));
    const transaction = vi.fn(
      async (callback: (tx: { insert: ReturnType<typeof vi.fn> }) => unknown) =>
        callback({
          insert: vi
            .fn()
            .mockReturnValueOnce(insertPoll())
            .mockReturnValueOnce(insertOption()),
        }),
    );
    const caller = appRouter.createCaller(
      createContext({ db: { transaction } }),
    );

    const result = await caller.polls.create(validInput);

    expect(result).toMatchObject({
      title: validInput.title,
      shareUrl: expect.stringMatching(
        /^https:\/\/tiebreak\.example\/p\/[0-9a-f-]{36}$/,
      ),
      closesAt: validInput.closesAt,
    });
    expect(result.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(transaction).toHaveBeenCalledOnce();
    expect(insertPoll).toHaveBeenCalledOnce();
    expect(insertOption).toHaveBeenCalledOnce();

    const pollValues = insertPoll.mock.results[0]?.value.values;
    const optionValues = insertOption.mock.results[0]?.value.values;
    expect(pollValues).toHaveBeenCalledWith(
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
    );
    expect(optionValues).toHaveBeenCalledWith([
      expect.objectContaining({
        pollId: result.id,
        label: "Pizza",
        source: "creator",
        displayOrder: 0,
        suggestionStatus: null,
        suggestedByName: null,
        suggestedByAvatar: null,
      }),
      expect.objectContaining({
        pollId: result.id,
        label: "Tacos",
        source: "creator",
        displayOrder: 1,
      }),
    ]);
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
    });
  });

  test("returns NOT_FOUND when the poll does not exist", async () => {
    const caller = appRouter.createCaller(createVoteContext({ poll: null }));

    await expect(
      caller.polls.getVotePage({ pollId: "missing", voterToken: "token-1" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  test("reports an existing poll-scoped token as already voted", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({ existingVote: { id: "vote-1" } }),
    );

    await expect(
      caller.polls.getVotePage({ pollId: "poll-1", voterToken: "token-1" }),
    ).resolves.toMatchObject({ alreadyVoted: true });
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

  test("casts a vote and returns the poll and generated vote IDs", async () => {
    const values = vi.fn();
    const insert = vi.fn(() => ({ values }));
    const execute = vi.fn();
    const findFirst = vi.fn().mockResolvedValue(undefined);
    const transaction = vi.fn(
      async (
        callback: (tx: {
          execute: typeof execute;
          query: {
            polls: { findFirst: ReturnType<typeof vi.fn> };
            votes: { findFirst: typeof findFirst };
          };
          insert: typeof insert;
        }) => unknown,
      ) =>
        callback({
          execute,
          query: {
            polls: { findFirst: vi.fn().mockResolvedValue(votePagePoll) },
            votes: { findFirst },
          },
          insert,
        }),
    );
    const caller = appRouter.createCaller(createVoteContext({ transaction }));

    await expect(caller.polls.castVote(validVote)).resolves.toEqual({
      pollId: "poll-1",
      voteId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        pollId: "poll-1",
        optionId: "option-1",
        voterName: "Alex",
        voterAvatar: validVote.voterAvatar,
        voterToken: "token-1",
        castAt: expect.any(Date),
      }),
    );
  });

  test("rejects an option that is not ballot-visible", async () => {
    const caller = appRouter.createCaller(createVoteContext());

    await expect(
      caller.polls.castVote({ ...validVote, optionId: "option-2" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  test("rejects a settled poll", async () => {
    const caller = appRouter.createCaller(
      createVoteContext({
        poll: {
          ...votePagePoll,
          status: "settled",
          settledAt: new Date(),
        } as never,
      }),
    );

    await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  test("rejects a duplicate poll-scoped token", async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: "vote-1" });
    const transaction = vi.fn(async (callback: (tx: unknown) => unknown) =>
      callback({
        execute: vi.fn(),
        query: {
          polls: { findFirst: vi.fn().mockResolvedValue(votePagePoll) },
          votes: { findFirst },
        },
        insert: vi.fn(),
      }),
    );
    const caller = appRouter.createCaller(
      createVoteContext({ existingVote: { id: "vote-1" }, transaction }),
    );

    await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  test("maps a database uniqueness violation to CONFLICT", async () => {
    const transaction = vi.fn().mockRejectedValue({ code: "23505" });
    const caller = appRouter.createCaller(createVoteContext({ transaction }));

    await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  test("maps a wrapped database uniqueness violation to CONFLICT", async () => {
    const transaction = vi.fn().mockRejectedValue({ cause: { code: "23505" } });
    const caller = appRouter.createCaller(createVoteContext({ transaction }));

    await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  test("serializes concurrent casts for one token across different options", async () => {
    let storedVote = false;
    let lock = Promise.resolve();
    const execute = vi.fn();
    const findFirst = vi.fn(async () =>
      storedVote ? { id: "vote-1" } : undefined,
    );
    const values = vi.fn(() => {
      storedVote = true;
    });
    const insert = vi.fn(() => ({ values }));
    const transaction = vi.fn(
      async (
        callback: (tx: {
          execute: typeof execute;
          query: {
            polls: { findFirst: ReturnType<typeof vi.fn> };
            votes: { findFirst: typeof findFirst };
          };
          insert: typeof insert;
        }) => unknown,
      ) => {
        const previous = lock;
        let release!: () => void;
        lock = new Promise<void>((resolve) => {
          release = resolve;
        });
        await previous;
        try {
          return await callback({
            execute,
            query: {
              polls: { findFirst: vi.fn().mockResolvedValue(votePagePoll) },
              votes: { findFirst },
            },
            insert,
          });
        } finally {
          release();
        }
      },
    );
    const context = createVoteContext({ transaction, existingVote: undefined });
    const caller = appRouter.createCaller(context);

    const first = caller.polls.castVote(validVote);
    const second = caller.polls.castVote({
      ...validVote,
      optionId: "option-3",
    });

    await expect(Promise.allSettled([first, second])).resolves.toEqual([
      {
        status: "fulfilled",
        value: expect.objectContaining({ pollId: "poll-1" }),
      },
      {
        status: "rejected",
        reason: expect.objectContaining({ code: "CONFLICT" }),
      },
    ]);
    expect(execute).toHaveBeenCalledTimes(2);
  });

  test("rechecks poll status after taking the advisory lock", async () => {
    const execute = vi.fn();
    const findPoll = vi.fn().mockResolvedValue({
      ...votePagePoll,
      status: "settled",
      settledAt: new Date(),
    });
    const insert = vi.fn(() => ({ values: vi.fn() }));
    const transaction = vi.fn(
      async (
        callback: (tx: {
          execute: typeof execute;
          query: {
            polls: { findFirst: typeof findPoll };
            votes: { findFirst: ReturnType<typeof vi.fn> };
          };
          insert: typeof insert;
        }) => unknown,
      ) =>
        callback({
          execute,
          query: {
            polls: { findFirst: findPoll },
            votes: { findFirst: vi.fn().mockResolvedValue(undefined) },
          },
          insert,
        }),
    );
    const caller = appRouter.createCaller(createVoteContext({ transaction }));

    await expect(caller.polls.castVote(validVote)).rejects.toMatchObject({
      code: "CONFLICT",
    });
    expect(execute).toHaveBeenCalledOnce();
    expect(findPoll).toHaveBeenCalledOnce();
    expect(insert).not.toHaveBeenCalled();
  });
});
