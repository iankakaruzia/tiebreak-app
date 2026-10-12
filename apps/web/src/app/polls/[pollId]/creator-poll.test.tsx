import { useQuery } from "@tanstack/react-query";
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

type Credit = { name: string; avatar: { seed: string; tint: string } };
type RaceRow = {
  id: string;
  label: string;
  votes: number;
  percent: number;
  relativeToLeader: number;
  suggestedBy: Credit | null;
  tiedWith: string[];
  mine: boolean;
};

type CreatorPollData = {
  id: string;
  title: string;
  status: "open" | "settled";
  closesAt: string;
  race: {
    totalVoters: number;
    tally: "ticks" | "meter";
    lead: { kind: "single"; aheadBy: number; backers: number; option: RaceRow };
    pack: RaceRow[];
  };
  crew: {
    count: number;
    recent: Array<{ seed: string; tint: string }>;
    lastCastAt: string | null;
  };
  pending: Array<{ id: string; label: string; suggestedBy: Credit }>;
  reveal?: unknown;
};

const queryState = vi.hoisted(() => ({
  data: undefined as CreatorPollData | undefined,
  isPending: false,
  isError: false,
  isFetching: false,
  error: null as { data?: { code?: string } } | null,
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
      getCreatorPoll: {
        queryOptions: (_input: unknown, options: unknown) => options,
      },
      moderateSuggestion: { mutationOptions: () => ({}) },
      endVoting: { mutationOptions: () => ({}) },
      reopenVoting: { mutationOptions: () => ({}) },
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
const row = (
  id: string,
  label: string,
  votes: number,
  percent: number,
  suggestedBy: Credit | null = null,
): RaceRow => ({
  id,
  label,
  votes,
  percent,
  relativeToLeader: votes / 5,
  suggestedBy,
  tiedWith: [],
  mine: false,
});

const base: CreatorPollData = {
  id: "pizza-night",
  title: "Pizza night: what are we ordering?",
  status: "open",
  closesAt: "2099-10-01T19:00:00.000Z",
  race: {
    totalVoters: 11,
    tally: "ticks",
    lead: {
      kind: "single",
      aheadBy: 2,
      backers: 5,
      option: row("detroit", "Detroit-style from Emmy’s", 5, 45, {
        name: "Priya",
        avatar: { seed: "Priya", tint: "f8c9b9" },
      }),
    },
    pack: [
      row("pepperoni", "Pepperoni from Slice House", 3, 27),
      row("veggie", "Veggie supreme from Nino’s", 2, 18),
      row("margherita", "Margherita from Lupa", 1, 9),
    ],
  },
  crew: {
    count: 11,
    recent: [
      { seed: "Priya", tint: "f8c9b9" },
      { seed: "Ada", tint: "cbe2d8" },
    ],
    lastCastAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  },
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
    queryState.isFetching = false;
    queryState.error = null;
    queryState.refetch.mockReset();
    mutateAsync.mockReset().mockResolvedValue({});
  });
  afterEach(cleanup);

  test("shows the honest race: ticks, counts beside percents, relative bars", () => {
    render(<CreatorPoll pollId="pizza-night" />);

    expect(document.title).toBe(
      "Pizza night: what are we ordering? · Tiebreak",
    );
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");

    expect(
      screen.getByRole("heading", { level: 1, name: base.title }),
    ).toBeInTheDocument();
    const leader = screen.getByRole("region", { name: "Leading option" });
    expect(leader).toHaveTextContent("Detroit-style from Emmy’s");
    expect(leader).toHaveTextContent("Suggested by Priya");
    expect(leader).toHaveTextContent("45%");
    expect(leader).toHaveTextContent("5 of 11 votes · ahead by 2");
    expect(screen.getByTestId("tally").children).toHaveLength(11);
    const pack = within(
      screen.getByRole("region", { name: "Other options" }),
    ).getAllByRole("listitem");
    expect(pack[0]).toHaveTextContent(/Pepperoni.*27%.*3 votes/);
    expect(pack[2]).not.toHaveTextContent("Suggested by");
    expect(document.body).toHaveTextContent(
      "11 votes in — still anyone’s game",
    );
    expect(document.body).toHaveTextContent(
      "11 of your crew voted · last one 2 minutes ago",
    );
    expect(document.body).toHaveTextContent("Live — updates as votes land");
    expect(document.body).not.toHaveTextContent(/write-in/i);
  });

  test("keeps link sharing and adds creator-only End voting", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockImplementation(writeText);
    render(<CreatorPoll pollId="pizza-night" />);

    expect(
      screen.getByRole("button", { name: "End voting" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/p/pizza-night`,
    );
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Link copied"),
    );
  });

  test("ends voting and refreshes the creator view", async () => {
    const user = userEvent.setup();
    render(<CreatorPoll pollId="pizza-night" />);

    await user.click(screen.getByRole("button", { name: "End voting" }));

    expect(mutateAsync).toHaveBeenCalledWith({ pollId: "pizza-night" });
    expect(queryState.refetch).toHaveBeenCalled();
  });

  test("a background poll does not disable moderation or move focus", () => {
    const view = render(<CreatorPoll pollId="pizza-night" />);
    const add = within(bubble("Sam")).getByRole("button", { name: "Add it" });
    add.focus();

    queryState.isFetching = true;
    view.rerender(<CreatorPoll pollId="pizza-night" />);

    expect(add).toHaveFocus();
    expect(add).not.toHaveAttribute("aria-disabled", "true");
    expect(add).toBeEnabled();
  });

  test("the race has one polite live region, silent on load", () => {
    const { container } = render(<CreatorPoll pollId="pizza-night" />);

    const live = container.querySelectorAll('[aria-live="polite"]');
    expect(live).toHaveLength(1);
    expect(live[0]).toBeEmptyDOMElement();
  });

  test("polls while voting is open and stops once the poll settles", () => {
    render(<CreatorPoll pollId="pizza-night" />);
    const options = vi.mocked(useQuery).mock.lastCall?.[0] as unknown as {
      refetchInterval: (query: {
        state: { data?: CreatorPollData };
      }) => unknown;
    };

    expect(options.refetchInterval({ state: { data: base } })).toBe(5000);
    expect(
      options.refetchInterval({
        state: { data: { ...base, status: "settled" } },
      }),
    ).toBe(false);
    expect(options.refetchInterval({ state: {} })).toBe(false);
  });

  test("shows two recent voters who picked the same face", () => {
    const face = { seed: "Priya", tint: "cbe2d8" };
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    queryState.data = { ...base, crew: { ...base.crew, recent: [face, face] } };
    render(<CreatorPoll pollId="pizza-night" />);

    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  test("a settled poll stops claiming to be live", () => {
    queryState.data = { ...base, status: "settled" };
    render(<CreatorPoll pollId="pizza-night" />);

    expect(document.body).not.toHaveTextContent("updates as votes land");
    expect(document.body).not.toHaveTextContent("Closes");
  });

  test("requires confirmation and a new defaulted deadline to reopen", async () => {
    queryState.data = {
      ...base,
      status: "settled",
      reveal: {
        title: base.title,
        shareUrl: "https://tiebreak.test/p/pizza-night",
        creatorName: "Morgan",
        settledAt: "2026-10-05T19:00:00.000Z",
        totalVoters: 0,
        options: [],
        result: { kind: "none", options: [] },
        viewer: { backedOptionIds: [], isLatecomer: false },
        copyResult: "Pizza result",
        copyLink: "https://tiebreak.test/p/pizza-night",
      },
    };
    const user = userEvent.setup();
    render(<CreatorPoll pollId="pizza-night" />);

    await user.click(screen.getByRole("button", { name: "Reopen voting" }));

    const dialog = screen.getByRole("dialog", { name: "Reopen voting?" });
    expect(dialog).toBeInTheDocument();
    const input = within(dialog).getByLabelText("New closing time");
    expect((input as HTMLInputElement).value).toMatch(
      /^20\d\d-\d\d-\d\dT\d\d:\d\d$/,
    );
    expect(
      within(dialog).getByRole("button", { name: "Keep it closed" }),
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "Reopen voting" }),
    );
    expect(mutateAsync).toHaveBeenCalledWith({
      pollId: "pizza-night",
      closesAt: expect.stringMatching(/Z$/),
    });
    expect(queryState.refetch).toHaveBeenCalled();
  });

  test("shows invalid reopen feedback inside the dialog and clears it on change", async () => {
    queryState.data = {
      ...base,
      status: "settled",
      reveal: {
        title: base.title,
        shareUrl: "https://tiebreak.test/p/pizza-night",
        creatorName: "Morgan",
        settledAt: "2026-10-05T19:00:00.000Z",
        totalVoters: 0,
        options: [],
        result: { kind: "none", options: [] },
        viewer: { backedOptionIds: [], isLatecomer: false },
        copyResult: "Pizza result",
        copyLink: "https://tiebreak.test/p/pizza-night",
      },
    };
    const user = userEvent.setup();
    render(<CreatorPoll pollId="pizza-night" />);

    await user.click(screen.getByRole("button", { name: "Reopen voting" }));
    const dialog = screen.getByRole("dialog", { name: "Reopen voting?" });
    const input = within(dialog).getByLabelText("New closing time");
    await user.clear(input);
    await user.type(input, "2020-01-01T00:00");
    await user.click(
      within(dialog).getByRole("button", { name: "Reopen voting" }),
    );

    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Choose a future closing time.",
    );
    expect(input).toHaveAttribute("aria-describedby", "reopen-error");

    await user.clear(input);
    expect(within(dialog).getByRole("alert")).toBeEmptyDOMElement();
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
      race: {
        ...base.race,
        pack: [
          ...base.race.pack,
          row("salads", "Just order salads", 0, 0, sam.suggestedBy),
        ],
      },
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
      screen.getByRole("region", { name: "Other options" }),
    ).getAllByRole("listitem")[3];
    expect(added).toHaveTextContent("0 votes");
    expect(added).toHaveTextContent("Suggested by Sam");
    expect(
      screen.queryByRole("region", { name: "Suggestion from Sam" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "The race" })).toHaveFocus();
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
      within(
        screen.getByRole("region", { name: "Other options" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(3);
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
    expect(screen.getByRole("heading", { name: "The race" })).toHaveFocus();
    expect(bubble("Ada")).toBeInTheDocument();
  });

  test("keeps showing the poll when a background refresh fails", () => {
    queryState.isError = true;
    render(<CreatorPoll pollId="pizza-night" />);

    expect(
      screen.getByRole("heading", { level: 1, name: base.title }),
    ).toBeInTheDocument();
  });

  test("shows the missing-poll message when a refresh returns not found", () => {
    queryState.isError = true;
    queryState.error = { data: { code: "NOT_FOUND" } };
    render(<CreatorPoll pollId="pizza-night" />);

    expect(
      screen.getByRole("heading", { name: "This poll is missing." }),
    ).toBeInTheDocument();
  });

  test("renders a missing-poll message when the poll is not the caller's", () => {
    queryState.data = undefined;
    queryState.isError = true;
    render(<CreatorPoll pollId="nope" />);

    expect(
      screen.getByRole("heading", { name: "This poll is missing." }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Poll not found · Tiebreak");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });
});
