import { cleanup, render, screen, within } from "@testing-library/react";
import type { Race, RaceOption } from "@tiebreak-app/api/race";
import { afterEach, describe, expect, test } from "vitest";

import { LeaderCard } from "./leader-card";
import { PackList } from "./pack-list";

afterEach(cleanup);

const row = (
  id: string,
  votes: number,
  percent: number,
  change: Partial<RaceOption> = {},
): RaceOption => ({
  id,
  label: id,
  votes,
  percent,
  relativeToLeader: votes / 5,
  suggestedBy: null,
  tiedWith: [],
  mine: false,
  ...change,
});

const pizza: Race = {
  totalVoters: 11,
  tally: "ticks",
  lead: {
    kind: "single",
    aheadBy: 2,
    backers: 5,
    option: row("Detroit-style", 5, 45, {
      suggestedBy: { name: "Priya", avatar: { seed: "Priya", tint: "f8c9b9" } },
    }),
  },
  pack: [
    row("Pepperoni", 3, 27, { mine: true }),
    row("Veggie", 2, 18),
    row("Margherita", 1, 9),
  ],
};

describe.each(["creator", "voter"] as const)("race, %s layout", (variant) => {
  test("the leader gets one tick per voter, hidden from assistive tech", () => {
    render(<LeaderCard race={pizza} variant={variant} />);

    const tally = screen.getByTestId("tally");
    expect(tally).toHaveAttribute("aria-hidden", "true");
    expect(tally.children).toHaveLength(11);
    expect(tally.querySelectorAll(".bg-butter")).toHaveLength(5);
  });

  test("the percent never travels without its count", () => {
    render(<LeaderCard race={pizza} variant={variant} />);

    const card = screen.getByRole("region", { name: "Leading option" });
    expect(card).toHaveTextContent("45%");
    expect(card).toHaveTextContent("5 of 11 votes · ahead by 2");
    expect(card).toHaveTextContent("Suggested by Priya");
    expect(card).toHaveTextContent("In the lead");
  });

  test("pack bars are relative to the leader and carry counts", () => {
    render(<PackList race={pizza} variant={variant} />);

    const rows = within(
      screen.getByRole("region", { name: "Other options" }),
    ).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent(/Pepperoni.*27%.*3 votes/);
    expect(rows[1]).toHaveTextContent(/Veggie.*18%.*2 votes/);
    expect(rows[2]).toHaveTextContent(/Margherita.*9%.*1 vote(?!s)/);
    expect(rows[0]?.querySelector("[data-bar]")).toHaveStyle({ width: "60%" });
    expect(
      within(rows[0] as HTMLElement).getByText("Your vote"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Your vote")).toHaveLength(1);
  });

  test("a tied lead is said in words and names every leader", () => {
    const tied: Race = {
      totalVoters: 11,
      tally: "ticks",
      lead: {
        kind: "tied",
        votesEach: 4,
        backers: 8,
        options: [row("Jaws", 4, 36), row("Heat", 4, 36)],
      },
      pack: [row("Alien", 3, 27)],
    };
    render(<LeaderCard race={tied} variant={variant} />);

    const card = screen.getByRole("region", { name: "Leading option" });
    expect(card).toHaveTextContent("Tied for the lead");
    expect(
      within(card)
        .getAllByRole("heading")
        .map((heading) => heading.textContent),
    ).toEqual(["Jaws", "Heat"]);
    expect(card).toHaveTextContent(
      "Tied at 4 votes each · 36% each of 11 votes",
    );
    expect(card).not.toHaveTextContent("ahead by");
    expect(
      screen.getByTestId("tally").querySelectorAll(".bg-butter"),
    ).toHaveLength(8);
  });

  test("a tie in the pack is said in words", () => {
    const film: Race = {
      ...pizza,
      pack: [
        row("Heat", 2, 29, { tiedWith: ["Everything Everywhere"] }),
        row("Everything Everywhere", 2, 29, { tiedWith: ["Heat"] }),
      ],
    };
    render(<PackList race={film} variant={variant} />);

    expect(
      screen.getByText("Tied with Everything Everywhere"),
    ).toBeInTheDocument();
    expect(screen.getByText("Tied with Heat")).toBeInTheDocument();
  });

  test("past twenty voters the ticks become one meter", () => {
    const big: Race = {
      ...pizza,
      totalVoters: 24,
      tally: "meter",
      lead: { ...pizza.lead, backers: 9 } as Race["lead"],
    };
    render(<LeaderCard race={big} variant={variant} />);

    const tally = screen.getByTestId("tally");
    expect(tally.children).toHaveLength(1);
    expect(tally.querySelector(".bg-butter")).toHaveStyle({ width: "37.5%" });
  });

  test("no votes means no invented leader", () => {
    const empty: Race = {
      totalVoters: 0,
      tally: "ticks",
      lead: { kind: "none" },
      pack: [row("A", 0, 0), row("B", 0, 0)],
    };
    render(<LeaderCard race={empty} variant={variant} />);

    expect(
      screen.getByRole("region", { name: "Leading option" }),
    ).toHaveTextContent("No votes yet");
    expect(screen.queryByTestId("tally")).not.toBeInTheDocument();
  });
});
