import { getTableColumns } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { options, polls, votes } from "./schema/polls";

describe("poll schema", () => {
  it("defines the poll-domain tables without denormalized counts", () => {
    expect(polls).toBeDefined();
    expect(options).toBeDefined();
    expect(votes).toBeDefined();

    const pollColumns = getTableColumns(polls);
    const optionColumns = getTableColumns(options);
    const voteColumns = getTableColumns(votes);

    expect(pollColumns).toHaveProperty("creatorName");
    expect(pollColumns).toHaveProperty("status");
    expect(pollColumns).toHaveProperty("closesAt");
    expect(pollColumns).not.toHaveProperty("voteCount");

    expect(optionColumns).toHaveProperty("pollId");
    expect(optionColumns).toHaveProperty("source");
    expect(optionColumns).toHaveProperty("suggestionStatus");
    expect(optionColumns).toHaveProperty("displayOrder");

    expect(voteColumns).toHaveProperty("pollId");
    expect(voteColumns).toHaveProperty("optionId");
    expect(voteColumns).toHaveProperty("voterToken");
    expect(voteColumns).toHaveProperty("voterAvatar");
    expect(voteColumns).toHaveProperty("castAt");
  });
});
