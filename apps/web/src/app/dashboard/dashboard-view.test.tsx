import { cleanup, render, screen } from "@testing-library/react";
import type {
  DashboardPoll,
  DashboardViewModel,
} from "@tiebreak-app/api/dashboard";
import { afterEach, describe, expect, test } from "vitest";

import DashboardView from "./dashboard-view";

const poll = (overrides: Partial<DashboardPoll>): DashboardPoll => ({
  id: "poll",
  title: "A poll",
  status: "open",
  closesAt: "2026-09-20T18:00:00Z",
  settledAt: null,
  shareUrl: "tiebreak.test/p/poll",
  voteCount: 0,
  pendingSuggestionCount: 0,
  result: null,
  ...overrides,
});

const empty: DashboardViewModel = {
  open: [],
  settled: [],
  featured: null,
  counts: { open: 0, settled: 0 },
};

const populated: DashboardViewModel = {
  open: [
    poll({
      id: "pizza-night",
      title: "Pizza night: what are we ordering?",
      voteCount: 11,
      pendingSuggestionCount: 1,
    }),
    poll({ id: "birthday-brunch", title: "Birthday brunch" }),
  ],
  settled: [
    poll({
      id: "meal-out",
      title: "Meal out: which date works?",
      status: "settled",
      settledAt: "2026-09-16T12:00:00Z",
      result: "Thursday 24 September won",
      voteCount: 4,
    }),
  ],
  featured: null,
  counts: { open: 2, settled: 1 },
};
populated.featured = populated.open[0] ?? null;

describe("DashboardView", () => {
  afterEach(cleanup);

  test("renders the focused first-run experience", () => {
    render(<DashboardView data={empty} creatorName="Morgan" />);

    expect(
      screen.getByRole("heading", { name: "Call it for the crew." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /new poll/i })).toHaveAttribute(
      "href",
      "/polls/new",
    );
    expect(screen.queryByText(/pizza night/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /example/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("empty-dashboard-illustration")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  test("renders populated triage with featured, open, and settled sections", () => {
    render(<DashboardView data={populated} creatorName="Morgan" />);

    expect(
      screen.getByRole("heading", { name: "Morgan's polls" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Needs you")).toBeInTheDocument();
    expect(screen.getByText("Still open")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Settled" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Closing soonest")).toBeInTheDocument();
    expect(screen.getByText("1 suggestion waiting")).toBeInTheDocument();
    expect(screen.getByText("Thursday 24 September won")).toBeInTheDocument();
  });

  test("links open polls to their creator page", () => {
    render(<DashboardView data={populated} creatorName="Morgan" />);

    expect(
      screen.getByRole("link", { name: "View live results" }),
    ).toHaveAttribute("href", "/polls/pizza-night");
    expect(
      screen.getByRole("link", { name: "Birthday brunch" }),
    ).toHaveAttribute("href", "/polls/birthday-brunch");
    expect(
      screen.queryByRole("link", { name: "Meal out: which date works?" }),
    ).not.toBeInTheDocument();
  });
});
