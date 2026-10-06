import { describe, expect, test } from "vitest";

import { buildCrew, buildRace, buildSettledReveal, TICK_LIMIT } from "./race";

const option = (
  id: string,
  displayOrder: number,
  change: Record<string, unknown> = {},
) =>
  ({
    id,
    pollId: "p",
    label: id,
    source: "creator",
    displayOrder,
    suggestionStatus: null,
    suggestedByName: null,
    suggestedByAvatar: null,
    suggestedByToken: null,
    ...change,
  }) as never;

const cast = (counts: Record<string, number>) =>
  Object.entries(counts).flatMap(([optionId, n]) =>
    Array.from({ length: n }, (_, i) => ({
      optionId,
      voterToken: `${optionId}-${i}`,
    })),
  );

const pizza = [
  option("detroit", 0, {
    source: "suggestion",
    suggestionStatus: "approved",
    suggestedByName: "Priya",
    suggestedByAvatar: { seed: "Priya", tint: "f8c9b9" },
  }),
  option("pepperoni", 1),
  option("veggie", 2),
  option("margherita", 3),
  option("salads", 4, { source: "suggestion", suggestionStatus: "pending" }),
];
const film = [option("jaws", 0), option("heat", 1), option("eeaao", 2)];
const two = [option("a", 0), option("b", 1)];

const settledVote = (
  optionId: string,
  voterToken: string,
  voterName: string,
) => ({
  optionId,
  voterToken,
  voterName,
  voterAvatar: { seed: voterName, tint: "cbe2d8" },
});

describe("buildRace", () => {
  test("pizza night: a clear leader with counts beside every percent", () => {
    const race = buildRace(
      pizza,
      cast({ detroit: 5, pepperoni: 3, veggie: 2, margherita: 1 }),
    );

    expect(race.totalVoters).toBe(11);
    expect(race.tally).toBe("ticks");
    expect(race.lead).toMatchObject({
      kind: "single",
      aheadBy: 2,
      backers: 5,
      option: {
        id: "detroit",
        votes: 5,
        percent: 45,
        suggestedBy: { name: "Priya" },
      },
    });
    expect(
      race.pack.map((o) => [o.id, o.votes, o.percent, o.relativeToLeader]),
    ).toEqual([
      ["pepperoni", 3, 27, 0.6],
      ["veggie", 2, 18, 0.4],
      ["margherita", 1, 9, 0.2],
    ]);
  });

  test("options off the ballot are not in the race, and neither are their votes", () => {
    const race = buildRace(
      [
        ...pizza,
        option("kebab", 5, {
          source: "suggestion",
          suggestionStatus: "declined",
        }),
      ],
      cast({ detroit: 1, salads: 2, kebab: 3 }),
    );

    expect(JSON.stringify(race)).not.toMatch(/salads|kebab/);
    expect(race.totalVoters).toBe(1);
    expect(race.lead).toMatchObject({
      option: { id: "detroit", percent: 100 },
    });
  });

  test("film club: pack rows that tie name each other", () => {
    const race = buildRace(film, cast({ jaws: 3, heat: 2, eeaao: 2 }));

    expect(race.lead).toMatchObject({ kind: "single", aheadBy: 1 });
    expect(race.pack.map((o) => [o.id, o.tiedWith])).toEqual([
      ["heat", ["eeaao"]],
      ["eeaao", ["heat"]],
    ]);
  });

  test("a tied lead keeps display order and names no winner", () => {
    const race = buildRace(film, cast({ heat: 4, jaws: 4, eeaao: 3 }));

    expect(race.lead).toMatchObject({ kind: "tied", votesEach: 4, backers: 8 });
    if (race.lead.kind !== "tied") throw new Error("expected a tie");
    expect(race.lead.options.map((o) => o.id)).toEqual(["jaws", "heat"]);
    expect(race.pack.map((o) => o.id)).toEqual(["eeaao"]);
  });

  test("no votes means no leader and no ties in words", () => {
    const race = buildRace(pizza, []);

    expect(race.lead).toEqual({ kind: "none" });
    expect(race.pack).toHaveLength(4);
    expect(
      race.pack.every(
        (o) =>
          o.percent === 0 &&
          o.relativeToLeader === 0 &&
          o.tiedWith.length === 0,
      ),
    ).toBe(true);
  });

  test("ticks up to the limit, a meter past it", () => {
    expect(buildRace(two, cast({ a: TICK_LIMIT })).tally).toBe("ticks");
    expect(buildRace(two, cast({ a: TICK_LIMIT, b: 1 })).tally).toBe("meter");
  });

  test("marks only the caller's own choice", () => {
    const race = buildRace(
      two,
      [
        { optionId: "a", voterToken: "me" },
        { optionId: "b", voterToken: "x" },
        { optionId: "b", voterToken: "y" },
      ],
      "me",
    );

    expect(race.pack.find((o) => o.id === "a")?.mine).toBe(true);
    expect(race.lead.kind === "single" && race.lead.option.mine).toBe(false);
    expect(JSON.stringify(race)).not.toMatch(/"me"|voterToken/);
  });

  test("counts voters, not rows, when one voter backs two options", () => {
    const race = buildRace(two, [
      { optionId: "a", voterToken: "v1" },
      { optionId: "b", voterToken: "v1" },
      { optionId: "a", voterToken: "v2" },
    ]);

    expect(race.totalVoters).toBe(2);
    expect(race.lead).toMatchObject({
      kind: "single",
      option: { percent: 100 },
      backers: 2,
    });
  });
});

describe("buildCrew", () => {
  test("counts voters and keeps the four newest faces", () => {
    const votes = ["a", "b", "c", "d", "e"].map((seed, i) => ({
      voterToken: seed,
      voterAvatar: { seed, tint: "cbe2d8" },
      castAt: new Date(2026, 0, 1, 12, i),
    }));

    const crew = buildCrew(votes);

    expect(crew.count).toBe(5);
    expect(crew.recent.map((a) => a.seed)).toEqual(["e", "d", "c", "b"]);
    expect(crew.lastCastAt).toBe(new Date(2026, 0, 1, 12, 4).toISOString());
  });

  test("an empty poll has no last vote", () => {
    expect(buildCrew([])).toEqual({ count: 0, recent: [], lastCastAt: null });
  });
});

describe("buildSettledReveal", () => {
  test("reveals a winner and attribution only after settlement", () => {
    const reveal = buildSettledReveal(
      pizza,
      [
        settledVote("detroit", "pri", "Priya"),
        settledVote("detroit", "ada", "Ada"),
        settledVote("pepperoni", "kai", "Kai"),
      ],
      "ada",
      {
        title: "Pizza night: what are we ordering?",
        shareUrl: "https://tiebreak.test/p/pizza",
        creatorName: "Morgan",
        closesAt: new Date("2026-10-05T18:00:00.000Z"),
        settledAt: new Date("2026-10-05T19:00:00.000Z"),
      },
    );

    expect(reveal.result).toMatchObject({
      kind: "winner",
      option: { id: "detroit", label: "detroit", votes: 2 },
      aheadBy: 1,
    });
    expect(
      reveal.result.kind === "winner" && reveal.result.option.voters,
    ).toEqual([
      expect.objectContaining({ name: "Priya" }),
      expect.objectContaining({ name: "You" }),
    ]);
    expect(reveal.copyResult).toBe(
      "Pizza night: what are we ordering? → detroit wins with 2 of 3 votes. https://tiebreak.test/p/pizza",
    );
    expect(reveal.copyLink).toBe("https://tiebreak.test/p/pizza");
  });

  test("preserves every tied leader with attribution and no winner", () => {
    const reveal = buildSettledReveal(
      film,
      [settledVote("jaws", "pri", "Priya"), settledVote("heat", "ada", "Ada")],
      undefined,
      {
        title: "Film night",
        shareUrl: "https://tiebreak.test/p/film",
        creatorName: "Morgan",
        closesAt: new Date("2026-10-05T18:00:00.000Z"),
        settledAt: new Date("2026-10-05T19:00:00.000Z"),
      },
    );

    expect(reveal.result).toMatchObject({
      kind: "tie",
      votesEach: 1,
      options: [
        { id: "jaws", voters: [expect.objectContaining({ name: "Priya" })] },
        { id: "heat", voters: [expect.objectContaining({ name: "Ada" })] },
      ],
    });
    expect(reveal.copyResult).toBe(
      "Film night → Tied at 1 votes each: jaws and heat, out of 2 votes. https://tiebreak.test/p/film",
    );
  });

  test("marks a viewer who did not vote as a latecomer", () => {
    const reveal = buildSettledReveal(
      two,
      [settledVote("a", "other", "Ada")],
      "late",
      {
        title: "Choose",
        shareUrl: "https://tiebreak.test/p/choose",
        creatorName: "Morgan",
        closesAt: new Date("2026-10-05T18:00:00.000Z"),
        settledAt: new Date("2026-10-05T19:00:00.000Z"),
      },
    );

    expect(reveal.viewer).toEqual({
      backedOptionIds: [],
      isLatecomer: true,
    });
    expect(reveal.options[1]).toMatchObject({
      label: "b",
      votes: 0,
      voters: [],
      emptyLabel: "Nobody took this one",
    });
  });

  test("filters backed options to ballot options and deduplicates them", () => {
    const reveal = buildSettledReveal(
      [
        ...two,
        option("declined", 2, {
          source: "suggestion",
          suggestionStatus: "declined",
        }),
      ],
      [
        settledVote("a", "me", "Morgan"),
        settledVote("a", "me", "Morgan"),
        settledVote("declined", "me", "Morgan"),
      ],
      "me",
      {
        title: "Choose",
        shareUrl: "https://tiebreak.test/p/choose",
        creatorName: "Morgan",
        closesAt: new Date("2026-10-05T18:00:00.000Z"),
        settledAt: null,
      },
    );

    expect(reveal.viewer.backedOptionIds).toEqual(["a"]);
  });

  test("uses the closing time when settlement time is unavailable", () => {
    const reveal = buildSettledReveal(two, [], undefined, {
      title: "Choose",
      shareUrl: "https://tiebreak.test/p/choose",
      creatorName: "Morgan",
      closesAt: new Date("2026-10-05T18:00:00.000Z"),
      settledAt: null,
    });

    expect(reveal.settledAt).toBe("2026-10-05T18:00:00.000Z");
  });
});
