import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

type CreatorPollData = {
  id: string;
  title: string;
  status: "open" | "settled";
  closesAt: string;
  options: Array<{
    id: string;
    label: string;
    voteCount: number;
    suggestedBy: {
      name: string;
      avatar: { seed: string; tint: string };
    } | null;
  }>;
  pending: Array<{
    id: string;
    label: string;
    suggestedBy: { name: string; avatar: { seed: string; tint: string } };
  }>;
};

const queryState = vi.hoisted(() => ({
  data: undefined as CreatorPollData | undefined,
  isPending: false,
  isError: false,
  refetch: vi.fn(),
}));
const mutateAsync = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-query", () => ({
  useMutation: vi.fn(() => ({ mutateAsync, isPending: false })),
  useQuery: vi.fn(() => queryState),
}));
vi.mock("@/utils/trpc", () => ({
  trpc: {
    polls: {
      getCreatorPoll: { queryOptions: () => ({}) },
      moderateSuggestion: { mutationOptions: () => ({}) },
    },
  },
}));

import CreatorPoll from "./creator-poll";

const sam = {
  id: "salads",
  label: "Just order salads",
  suggestedBy: { name: "Sam", avatar: { seed: "Sam", tint: "f6e0a4" } },
};
const ada = {
  id: "calzone",
  label: "Calzones",
  suggestedBy: { name: "Ada", avatar: { seed: "Ada", tint: "f8c9b9" } },
};
const base: CreatorPollData = {
  id: "pizza-night",
  title: "Pizza night: what are we ordering?",
  status: "open",
  closesAt: "2099-10-01T19:00:00.000Z",
  options: [
    {
      id: "detroit",
      label: "Detroit-style from Emmy’s",
      voteCount: 5,
      suggestedBy: { name: "Priya", avatar: { seed: "Priya", tint: "f8c9b9" } },
    },
    {
      id: "margherita",
      label: "Margherita from Lupa",
      voteCount: 1,
      suggestedBy: null,
    },
  ],
  pending: [sam],
};

/** The server's answer after a ruling: what the next refetch returns. */
function afterRuling(next: CreatorPollData) {
  const view = render(<CreatorPoll pollId="pizza-night" />);
  queryState.refetch.mockImplementation(async () => {
    queryState.data = next;
    view.rerender(<CreatorPoll pollId="pizza-night" />);
  });
}

const bubble = (name: string) =>
  screen.getByRole("region", { name: `Suggestion from ${name}` });

describe("CreatorPoll", () => {
  beforeEach(() => {
    queryState.data = base;
    queryState.isPending = false;
    queryState.isError = false;
    queryState.refetch.mockReset();
    mutateAsync.mockReset().mockResolvedValue({});
  });
  afterEach(cleanup);

  test("lists the ballot with counts and suggester credit", () => {
    render(<CreatorPoll pollId="pizza-night" />);

    expect(
      screen.getByRole("heading", { level: 1, name: base.title }),
    ).toBeInTheDocument();
    const ballot = screen.getByRole("list", { name: "On the ballot" });
    const [detroit, margherita] = within(ballot).getAllByRole("listitem");
    expect(detroit).toHaveTextContent("Detroit-style from Emmy’s");
    expect(detroit).toHaveTextContent("5 votes");
    expect(detroit).toHaveTextContent("Suggested by Priya");
    expect(margherita).toHaveTextContent("1 vote");
    expect(margherita).not.toHaveTextContent("Suggested by");
    expect(document.body).not.toHaveTextContent(/write-in/i);
  });

  test("shows the pending bubble with the host copy and both rulings", () => {
    render(<CreatorPoll pollId="pizza-night" />);

    const card = bubble("Sam");
    expect(card).toHaveTextContent("Sam suggested: “Just order salads”");
    expect(card).toHaveTextContent(
      "Approve it and it joins with 0 votes — your call, house rules",
    );
    expect(
      within(card).getByRole("button", { name: "Add it" }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Not this time" }),
    ).toBeInTheDocument();
  });

  test("Add it puts the option on the ballot at 0 votes, announces it, and focuses the ballot heading", async () => {
    afterRuling({
      ...base,
      pending: [],
      options: [
        ...base.options,
        {
          id: "salads",
          label: "Just order salads",
          voteCount: 0,
          suggestedBy: sam.suggestedBy,
        },
      ],
    });
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Add it" }),
    );

    expect(mutateAsync).toHaveBeenCalledWith({
      pollId: "pizza-night",
      optionId: "salads",
      action: "approve",
    });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Just order salads added to the ballot with 0 votes",
      ),
    );
    const added = within(
      screen.getByRole("list", { name: "On the ballot" }),
    ).getAllByRole("listitem")[2];
    expect(added).toHaveTextContent("0 votes");
    expect(added).toHaveTextContent("Suggested by Sam");
    expect(
      screen.queryByRole("region", { name: "Suggestion from Sam" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "On the ballot" }),
    ).toHaveFocus();
  });

  test("Add it moves focus to the next pending suggestion when one remains", async () => {
    queryState.data = { ...base, pending: [sam, ada] };
    afterRuling({ ...base, pending: [ada] });
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Add it" }),
    );

    await waitFor(() => expect(bubble("Ada")).toHaveFocus());
  });

  test("Not this time declines, announces it, and focuses a receipt with Undo next", async () => {
    afterRuling({ ...base, pending: [] });
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Not this time" }),
    );

    expect(mutateAsync).toHaveBeenCalledWith({
      pollId: "pizza-night",
      optionId: "salads",
      action: "decline",
    });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Suggestion declined — nothing changed on the ballot",
      ),
    );
    const receipt = screen.getByRole("group", { name: "Declined suggestion" });
    expect(receipt).toHaveTextContent(/Sam’s suggestion declined/);
    expect(receipt).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Undo" })).toHaveFocus();
    expect(
      screen.getByRole("list", { name: "On the ballot" }).children,
    ).toHaveLength(2);
  });

  test("Undo restores the suggestion, announces it, and focuses the restored bubble", async () => {
    afterRuling({ ...base, pending: [] });
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Not this time" }),
    );
    queryState.refetch.mockImplementation(async () => {
      queryState.data = base;
    });
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));

    expect(mutateAsync).toHaveBeenLastCalledWith({
      pollId: "pizza-night",
      optionId: "salads",
      action: "restore",
    });
    await waitFor(() => expect(bubble("Sam")).toHaveFocus());
    expect(screen.getByRole("status")).toHaveTextContent(
      "Suggestion restored. It is waiting on you again.",
    );
    expect(
      screen.queryByRole("button", { name: "Undo" }),
    ).not.toBeInTheDocument();
  });

  test("keeps the bubble and says so when a ruling fails", async () => {
    mutateAsync.mockRejectedValue(new Error("nope"));
    render(<CreatorPoll pollId="pizza-night" />);
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Add it" }),
    );

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "That didn’t go through. Try again.",
      ),
    );
    expect(bubble("Sam")).toBeInTheDocument();
  });

  test("Undo keeps the receipt until the restored bubble exists", async () => {
    afterRuling({ ...base, pending: [] });
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Not this time" }),
    );
    let finishRefetch = () => {};
    queryState.refetch.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishRefetch = () => {
            queryState.data = base;
            resolve();
          };
        }),
    );
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => expect(queryState.refetch).toHaveBeenCalledTimes(2));

    expect(
      screen.getByRole("group", { name: "Declined suggestion" }),
    ).toBeInTheDocument();
    expect(document.body).not.toHaveFocus();

    await act(async () => finishRefetch());
    await waitFor(() => expect(bubble("Sam")).toHaveFocus());
  });

  test("empties the status while a ruling is in flight so a repeated outcome is announced again", async () => {
    mutateAsync.mockRejectedValueOnce(new Error("nope"));
    render(<CreatorPoll pollId="pizza-night" />);
    const addIt = () =>
      within(bubble("Sam")).getByRole("button", { name: "Add it" });
    await userEvent.click(addIt());
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "That didn’t go through. Try again.",
      ),
    );

    let fail = () => {};
    mutateAsync.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          fail = () => reject(new Error("nope"));
        }),
    );
    await userEvent.click(addIt());
    await waitFor(() =>
      expect(screen.getByRole("status")).toBeEmptyDOMElement(),
    );

    await act(async () => fail());
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "That didn’t go through. Try again.",
      ),
    );
  });

  test("shows the server's reason and refreshes when a ruling conflicts", async () => {
    mutateAsync.mockRejectedValue({
      data: { code: "CONFLICT" },
      message: "Voting has closed.",
    });
    render(<CreatorPoll pollId="pizza-night" />);
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Add it" }),
    );

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Voting has closed.",
      ),
    );
    expect(queryState.refetch).toHaveBeenCalledOnce();
  });

  test("drops the receipt and focuses the ballot heading when Undo conflicts", async () => {
    afterRuling({ ...base, pending: [] });
    await userEvent.click(
      within(bubble("Sam")).getByRole("button", { name: "Not this time" }),
    );
    mutateAsync.mockRejectedValue({
      data: { code: "CONFLICT" },
      message: "Sam has sent a newer suggestion.",
    });
    queryState.refetch.mockImplementation(async () => {
      queryState.data = { ...base, pending: [ada] };
    });
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Sam has sent a newer suggestion.",
      ),
    );
    expect(
      screen.queryByRole("button", { name: "Undo" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "On the ballot" }),
    ).toHaveFocus();
    expect(bubble("Ada")).toBeInTheDocument();
  });

  test("keeps showing the poll when a background refresh fails", () => {
    queryState.isError = true;
    render(<CreatorPoll pollId="pizza-night" />);

    expect(
      screen.getByRole("heading", { level: 1, name: base.title }),
    ).toBeInTheDocument();
  });

  test("renders a missing-poll message when the poll is not the caller's", () => {
    queryState.data = undefined;
    queryState.isError = true;
    render(<CreatorPoll pollId="nope" />);

    expect(
      screen.getByRole("heading", { name: "This poll is missing." }),
    ).toBeInTheDocument();
  });
});
