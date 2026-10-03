import type { Race, RaceOption } from "@tiebreak-app/api/race";
import { describe, expect, test } from "vitest";

import {
  formatVotes,
  joinNames,
  leadLine,
  raceLine,
  summarize,
} from "./race-copy";

const row = (label: string, votes: number, percent: number): RaceOption => ({
  id: label,
  label,
  votes,
  percent,
  relativeToLeader: 1,
  suggestedBy: null,
  tiedWith: [],
  mine: false,
});
const single = (aheadBy: number): Race => ({
  totalVoters: 11,
  tally: "ticks",
  pack: [],
  lead: {
    kind: "single",
    option: row("Detroit-style", 5, 45),
    aheadBy,
    backers: 5,
  },
});
const tied: Race = {
  totalVoters: 11,
  tally: "ticks",
  pack: [],
  lead: {
    kind: "tied",
    options: [row("Jaws", 4, 36), row("Heat", 4, 36)],
    votesEach: 4,
    backers: 8,
  },
};
const none: Race = {
  totalVoters: 0,
  tally: "ticks",
  pack: [],
  lead: { kind: "none" },
};

describe("race copy", () => {
  test("plurals", () => {
    expect(formatVotes(1)).toBe("1 vote");
    expect(formatVotes(0)).toBe("0 votes");
    expect(formatVotes(11)).toBe("11 votes");
  });

  test("joins names the way a person would", () => {
    expect(joinNames(["Jaws"])).toBe("Jaws");
    expect(joinNames(["Jaws", "Heat"])).toBe("Jaws and Heat");
    expect(joinNames(["Jaws", "Heat", "Alien"])).toBe("Jaws, Heat and Alien");
  });

  test("the lead line pairs the count with its total", () => {
    expect(leadLine(single(2))).toBe("5 of 11 votes · ahead by 2");
    expect(leadLine(tied)).toBe("Tied at 4 votes each · 36% each of 11 votes");
    expect(leadLine(none)).toBe("");
  });

  test("the scoreline keeps the race alive in words", () => {
    expect(raceLine(single(2))).toEqual({
      count: "11 votes in",
      mood: "still anyone’s game",
    });
    expect(raceLine(single(3))).toEqual({
      count: "11 votes in",
      mood: "Detroit-style is pulling ahead",
    });
    expect(raceLine(tied)).toEqual({
      count: "11 votes in",
      mood: "it’s a dead heat",
    });
    expect(raceLine(none)).toBeNull();
  });

  test("one sentence for the live region", () => {
    expect(summarize(single(2))).toBe(
      "Detroit-style leads with 5 of 11 votes, ahead by 2.",
    );
    expect(summarize(tied)).toBe(
      "Jaws and Heat are tied for the lead at 4 votes each. 11 votes in.",
    );
    expect(summarize(none)).toBe("No votes yet.");
  });
});
