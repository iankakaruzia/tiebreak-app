import { appRouter } from "@tiebreak-app/api/routers/index";
import { describe, expect, test, vi } from "vitest";

describe("dashboard query", () => {
  test("loads related polls only for the authenticated creator", async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const caller = appRouter.createCaller({
      auth: null,
      db: { query: { polls: { findMany } } },
      session: {
        user: { id: "creator-42" },
      },
    } as never);

    await expect(caller.dashboard()).resolves.toEqual({
      open: [],
      settled: [],
      featured: null,
      counts: { open: 0, settled: 0 },
    });

    const query = findMany.mock.calls[0]?.[0] as {
      where: (
        fields: { creatorId: string },
        operators: { eq: (column: string, value: string) => unknown },
      ) => unknown;
      with: { options: true; votes: true };
    };
    const eq = vi.fn((column: string, value: string) => ({ column, value }));

    query.where({ creatorId: "creator_id" }, { eq });

    expect(eq).toHaveBeenCalledWith("creator_id", "creator-42");
    expect(query.with).toEqual({ options: true, votes: true });
  });
});
