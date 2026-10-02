import { getTableColumns } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";

import {
  optionSource,
  options,
  pollStatus,
  polls,
  pollType,
  suggestionStatus,
  votes,
} from "./schema/polls";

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

    expect(pollStatus.enumValues).toEqual(["open", "settled"]);
    expect(pollType.enumValues).toEqual(["single", "multi"]);
    expect(optionSource.enumValues).toEqual(["creator", "suggestion"]);
    expect(suggestionStatus.enumValues).toEqual([
      "pending",
      "approved",
      "declined",
    ]);
    expect(
      getTableConfig(votes).indexes.some(
        (index) =>
          index.config.name === "votes_poll_id_option_id_voter_token_uidx",
      ),
    ).toBe(true);
  });

  it("limits each voter to one pending suggestion per poll", () => {
    expect(getTableColumns(options)).toHaveProperty("suggestedByToken");

    const index = getTableConfig(options).indexes.find(
      (item) => item.config.name === "options_one_pending_per_voter_uidx",
    );
    expect(index?.config.unique).toBe(true);
    expect(index?.config.where).toBeDefined();
  });
});
