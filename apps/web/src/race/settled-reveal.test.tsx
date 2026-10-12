import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { SettledReveal } from "@tiebreak-app/api/race";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SettledRevealView } from "./settled-reveal";

const voter = (name: string) => ({
  name,
  avatar: { seed: name, tint: "cbe2d8" },
});

const option = (
  id: string,
  label: string,
  votes: number,
  suggestedBy: {
    name: string;
    avatar: { seed: string; tint: string };
  } | null = null,
) => ({
  id,
  label,
  votes,
  percent: votes * 10,
  suggestedBy,
  voters: Array.from({ length: votes }, (_, index) =>
    voter(index === 0 ? "You" : `${label} voter ${index}`),
  ),
  emptyLabel: votes ? null : "Nobody took this one",
});

const winner: SettledReveal = {
  title: "Meal out: which night works?",
  shareUrl: "https://tiebreak.test/p/meal-out",
  creatorName: "Morgan",
  settledAt: "2026-10-05T19:00:00.000Z",
  totalVoters: 9,
  options: [
    option("thursday", "Thursday 24 September", 4),
    option("friday", "Friday 25 September", 3),
    option("saturday", "Saturday 26 September", 2),
    option("tuesday", "Tuesday 22 September", 0),
  ],
  result: {
    kind: "winner",
    option: option("thursday", "Thursday 24 September", 4),
    aheadBy: 1,
  },
  viewer: { backedOptionIds: ["thursday"], isLatecomer: false },
  copyResult:
    "Meal out: which night works? → Thursday 24 September wins with 4 of 9 votes. https://tiebreak.test/p/meal-out",
  copyLink: "https://tiebreak.test/p/meal-out",
};

const tie: SettledReveal = {
  ...winner,
  title: "Pizza night: what are we ordering?",
  totalVoters: 11,
  options: [option("detroit", "Detroit-style from Emmy’s", 4)],
  result: {
    kind: "tie",
    options: [
      option("detroit", "Detroit-style from Emmy’s", 4),
      option("pepperoni", "Pepperoni from Slice House", 4),
    ],
    votesEach: 4,
  },
  viewer: { backedOptionIds: [], isLatecomer: true },
  copyResult:
    "Pizza night: what are we ordering? → Tied at 4 votes each: Detroit-style from Emmy’s and Pepperoni from Slice House, out of 11 votes. https://tiebreak.test/p/pizza-night",
  copyLink: "https://tiebreak.test/p/pizza-night",
};

describe("SettledRevealView", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  test("renders a winner with attribution and a distinct Copy result action", async () => {
    const user = userEvent.setup();

    render(<SettledRevealView reveal={winner} isCreator={false} />);

    expect(document.title).toBe(
      "It’s settled · Meal out: which night works? · Tiebreak",
    );
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");

    expect(
      screen.getByRole("heading", { name: "It’s settled." }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Winning option" }),
    ).toHaveTextContent(/winner/i);
    expect(
      screen.getByRole("region", { name: "Winning option" }),
    ).toHaveTextContent("Backed by");
    expect(screen.getByText("Nobody took this one")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copy result" }));

    await screen.findByText("Result copied");
    expect(screen.getByRole("status")).toHaveTextContent("Result copied");

    await user.click(screen.getByRole("button", { name: "Copy link" }));
    await screen.findByText("Link copied");
    expect(screen.getByRole("status")).toHaveTextContent("Link copied");
  });

  test("gives a tie two identical butter cards without winner language", async () => {
    const user = userEvent.setup();

    render(<SettledRevealView reveal={tie} isCreator onReopen={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Tied at 4 votes each." }),
    ).toBeInTheDocument();
    const tied = screen.getByRole("region", { name: "Tied options" });
    expect(within(tied).getAllByText(/tied/i)).toHaveLength(2);
    expect(within(tied).queryByText(/winner/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reopen voting" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copy result" }));
    await screen.findByText("Result copied");
  });

  test("shows a neutral latecomer note without creator controls", () => {
    render(<SettledRevealView reveal={tie} isCreator={false} />);

    expect(screen.getByText("You didn’t vote this time.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reopen voting" }),
    ).not.toBeInTheDocument();
  });

  test("shows suggestion attribution after settlement", () => {
    const suggestedOption = option(
      "suggested",
      "A new option",
      2,
      voter("Riley"),
    );
    render(
      <SettledRevealView
        reveal={{
          ...winner,
          options: [suggestedOption],
          result: {
            kind: "winner",
            option: suggestedOption,
            aheadBy: 2,
          },
        }}
        isCreator={false}
      />,
    );

    expect(screen.getByText("Suggested by Riley")).toBeInTheDocument();
  });
});
