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
