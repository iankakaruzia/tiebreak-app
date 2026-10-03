import { buildDashboardViewModel } from "@tiebreak-app/api/dashboard";

import type { Option, Poll, Vote } from "@tiebreak-app/db/schema/polls";
import { describe, expect, test } from "vitest";

const poll = (overrides: Partial<Poll>): Poll => ({
  id: "poll",
  creatorId: "creator-1",
  creatorName: "Morgan",
  creatorAvatar: { seed: "Morgan", tint: "cbe2d8" },
  title: "A poll",
  type: "single",
  maxChoices: 1,
  suggestionsEnabled: true,
  status: "open",
  createdAt: new Date("2026-09-17T08:00:00Z"),
  closesAt: new Date("2026-09-20T18:00:00Z"),
  settledAt: null,
  shareUrl: "tiebreak.test/p/poll",
  ...overrides,
});

const option = (overrides: Partial<Option>): Option => ({
  id: "option",
  pollId: "poll",
  label: "An option",
  source: "creator",
  displayOrder: 0,
  suggestionStatus: null,
  suggestedByName: null,
  suggestedByAvatar: null,
  suggestedByToken: null,
  ...overrides,
});

const vote = (overrides: Partial<Vote>): Vote => ({
  id: "vote",
  pollId: "poll",
  optionId: "option",
  voterName: "Priya",
  voterAvatar: { seed: "Priya", tint: "f8c9b9" },
  voterToken: "token",
  castAt: new Date("2026-09-17T10:00:00Z"),
  ...overrides,
});

describe("buildDashboardViewModel", () => {
  test("derives counts, features the earliest open poll, and groups settled polls", () => {
    const pizza = poll({
      id: "pizza-night",
      title: "Pizza night: what are we ordering?",
      closesAt: new Date("2026-09-17T18:00:00Z"),
    });
    const film = poll({
      id: "friday-film-club",
      title: "Friday film club",
      closesAt: new Date("2026-09-18T19:00:00Z"),
    });
    const brunch = poll({
      id: "birthday-brunch",
      title: "Birthday brunch",
      closesAt: new Date("2026-09-19T19:00:00Z"),
    });
    const meal = poll({
      id: "meal-out",
      title: "Meal out: which date works?",
      status: "settled",
      settledAt: new Date("2026-09-16T12:00:00Z"),
    });
    const rows = [
      {
        ...pizza,
        options: [
          option({ id: "detroit", pollId: pizza.id, label: "Detroit-style" }),
          option({
            id: "salads",
            pollId: pizza.id,
            source: "suggestion",
            suggestionStatus: "pending",
            suggestedByName: "Sam",
            suggestedByAvatar: { seed: "Sam", tint: "f6e0a4" },
          }),
        ],
        votes: Array.from({ length: 11 }, (_, index) =>
          vote({
            id: `pizza-vote-${index}`,
            pollId: pizza.id,
            optionId: "detroit",
          }),
        ),
      },
      {
        ...film,
        options: [option({ id: "film-option", pollId: film.id })],
        votes: [
          vote({ id: "film-vote", pollId: film.id, optionId: "film-option" }),
        ],
      },
      {
        ...brunch,
        options: [option({ id: "brunch-option", pollId: brunch.id })],
        votes: [],
      },
      {
        ...meal,
        options: [
          option({
            id: "thursday",
            pollId: meal.id,
            label: "Thursday 24 September",
          }),
        ],
        votes: Array.from({ length: 4 }, (_, index) =>
          vote({
            id: `meal-vote-${index}`,
            pollId: meal.id,
            optionId: "thursday",
          }),
        ),
      },
    ];

    const result = buildDashboardViewModel(rows);

    expect(result.counts).toEqual({ open: 3, settled: 1 });
    expect(result.featured?.id).toBe("pizza-night");
    expect(result.featured?.voteCount).toBe(11);
    expect(result.featured?.pendingSuggestionCount).toBe(1);
    expect(result.open.map((item) => item.id)).toEqual([
      "pizza-night",
      "friday-film-club",
      "birthday-brunch",
    ]);
    expect(result.settled[0]?.result).toBe("Thursday 24 September won");
  });

  test("excludes votes for pending suggestions and handles an empty dashboard", () => {
    const pending = poll({ id: "pending-poll" });
    const rows = [
      {
        ...pending,
        options: [
          option({ id: "creator-option", pollId: pending.id }),
          option({
            id: "pending-option",
            pollId: pending.id,
            source: "suggestion",
            suggestionStatus: "pending",
            suggestedByName: "Sam",
            suggestedByAvatar: { seed: "Sam", tint: "f6e0a4" },
          }),
        ],
        votes: [
          vote({
            id: "creator-vote",
            pollId: pending.id,
            optionId: "creator-option",
          }),
          vote({
            id: "pending-vote",
            pollId: pending.id,
            optionId: "pending-option",
          }),
        ],
      },
    ];

    const result = buildDashboardViewModel(rows);

    expect(result.featured?.voteCount).toBe(1);
    expect(result.featured?.pendingSuggestionCount).toBe(1);
    expect(buildDashboardViewModel([])).toEqual({
      open: [],
      settled: [],
      featured: null,
      counts: { open: 0, settled: 0 },
    });
  });
});
