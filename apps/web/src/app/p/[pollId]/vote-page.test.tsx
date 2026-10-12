import { useQuery } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { SettledReveal } from "@tiebreak-app/api/race";
import { afterEach, describe, expect, test, vi } from "vitest";

const queryState = vi.hoisted(() => ({
  data: undefined as VotePageData | undefined,
  isPending: false,
  isError: false,
  error: null as { data?: { code?: string } } | null,
  refetch: vi.fn(),
}));
const mutateAsync = vi.hoisted(() => vi.fn());
const mutationState = vi.hoisted(() => ({ isPending: false }));

vi.mock("@tanstack/react-query", () => ({
  useMutation: vi.fn(() => ({ mutateAsync, ...mutationState })),
  useQuery: vi.fn(() => queryState),
}));

vi.mock("@/utils/trpc", () => ({
  trpc: {
    polls: {
      getVotePage: {
        queryOptions: (_input: unknown, options: unknown) => options,
      },
      castVote: { mutationOptions: () => ({}) },
      suggest: { mutationOptions: () => ({}) },
    },
  },
}));

import VotePage from "./vote-page";

type RaceRow = {
  id: string;
  label: string;
  votes: number;
  percent: number;
  relativeToLeader: number;
  suggestedBy: { name: string; avatar: { seed: string; tint: string } } | null;
  tiedWith: string[];
  mine: boolean;
};

type VotePageData = {
  race: {
    totalVoters: number;
    tally: "ticks" | "meter";
    lead: { kind: "single"; aheadBy: number; backers: number; option: RaceRow };
    pack: RaceRow[];
  } | null;
  me: {
    name: string;
    avatar: { seed: string; tint: string };
    choiceIds: string[];
  } | null;
  alreadyVoted: boolean;
  mySuggestion: { label: string } | null;
  poll: {
    id: string;
    creatorName: string;
    title: string;
    suggestionsEnabled: boolean;
    status: "open" | "settled";
    closesAt: string;
    options: Array<{ id: string; label: string; displayOrder: number }>;
  };
  reveal?: SettledReveal | null;
};

const data: VotePageData = {
  race: null,
  me: null,
  alreadyVoted: false,
  mySuggestion: null,
  poll: {
    id: "pizza-night",
    creatorName: "Morgan",
    title: "Pizza night: what are we ordering?",
    suggestionsEnabled: true,
    status: "open",
    closesAt: "2099-10-01T19:00:00.000Z",
    options: [
      { id: "detroit", label: "Detroit-style from Emmy’s", displayOrder: 0 },
      { id: "pepperoni", label: "Pepperoni from Slice House", displayOrder: 1 },
      { id: "veggie", label: "Veggie supreme from Nino’s", displayOrder: 2 },
      { id: "margherita", label: "Margherita from Lupa", displayOrder: 3 },
    ],
  },
};

const packRow = (
  id: string,
  label: string,
  votes: number,
  percent: number,
  mine = false,
): RaceRow => ({
  id,
  label,
  votes,
  percent,
  relativeToLeader: votes / 5,
  suggestedBy: null,
  tiedWith: [],
  mine,
});

const voted: VotePageData = {
  ...data,
  alreadyVoted: true,
  me: {
    name: "Sam",
    avatar: { seed: "Sam", tint: "f6e0a4" },
    choiceIds: ["pepperoni"],
  },
  race: {
    totalVoters: 11,
    tally: "ticks",
    lead: {
      kind: "single",
      aheadBy: 2,
      backers: 5,
      option: {
        ...packRow("detroit", "Detroit-style from Emmy’s", 5, 45),
        suggestedBy: {
          name: "Priya",
          avatar: { seed: "Priya", tint: "f8c9b9" },
        },
      },
    },
    pack: [
      packRow("pepperoni", "Pepperoni from Slice House", 3, 27, true),
      packRow("veggie", "Veggie supreme from Nino’s", 2, 18),
      packRow("margherita", "Margherita from Lupa", 1, 9),
    ],
  },
};

const settledReveal: SettledReveal = {
  title: voted.poll.title,
  shareUrl: "https://tiebreak.test/p/pizza-night",
  creatorName: "Morgan",
  settledAt: "2026-10-05T19:00:00.000Z",
  totalVoters: 11,
  options: [
    {
      id: "pepperoni",
      label: "Pepperoni from Slice House",
      votes: 5,
      percent: 45,
      suggestedBy: null,
      voters: [{ name: "Sam", avatar: { seed: "Sam", tint: "f6e0a4" } }],
      emptyLabel: null,
    },
    {
      id: "detroit",
      label: "Detroit-style from Emmy’s",
      votes: 4,
      percent: 36,
      suggestedBy: null,
      voters: [{ name: "Priya", avatar: { seed: "Priya", tint: "f8c9b9" } }],
      emptyLabel: null,
    },
  ],
  result: {
    kind: "winner",
    option: {
      id: "pepperoni",
      label: "Pepperoni from Slice House",
      votes: 5,
      percent: 45,
      suggestedBy: null,
      voters: [{ name: "Sam", avatar: { seed: "Sam", tint: "f6e0a4" } }],
      emptyLabel: null,
    },
    aheadBy: 1,
  },
  viewer: { backedOptionIds: ["pepperoni"], isLatecomer: false },
  copyResult:
    "Pizza night: what are we ordering? → Pepperoni from Slice House wins with 5 of 11 votes. https://tiebreak.test/p/pizza-night",
  copyLink: "https://tiebreak.test/p/pizza-night",
};

describe("VotePage", () => {
  afterEach(() => {
    cleanup();
    queryState.data = data;
    queryState.isPending = false;
    queryState.isError = false;
    queryState.error = null;
    mutationState.isPending = false;
    mutateAsync.mockReset();
    queryState.refetch.mockReset();
    document.title = "";
    localStorage.clear();
  });

  test("starts with an empty ballot and a disabled cast button", () => {
    queryState.data = data;
    render(<VotePage pollId="pizza-night" />);

    expect(
      screen.getByRole("heading", { name: data.poll.title }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio", { name: /face/i })).toHaveLength(6);
    expect(
      screen.queryByRole("link", { name: "Skip to content" }),
    ).not.toBeInTheDocument();
    expect(document.title).toBe(
      "Cast your vote · Pizza night: what are we ordering? · Tiebreak",
    );
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1");
    expect(
      screen.getAllByRole("radio", { name: /peach|teal|butter|lilac/i }),
    ).toHaveLength(4);
    expect(
      screen
        .getAllByRole("radio", { name: /peach|teal|butter|lilac/i })
        .every((radio) => radio.getAttribute("aria-checked") === "false"),
    ).toBe(true);
    const optionGroup = screen.getByRole("group", { name: "Pick one" });
    expect(optionGroup).toBeInTheDocument();
    expect(within(optionGroup).getAllByRole("radio")).toHaveLength(4);
    expect(
      within(optionGroup)
        .getAllByRole("radio")
        .every((radio) => !(radio as HTMLInputElement).checked),
    ).toBe(true);
    expect(screen.getByRole("button", { name: "Cast my vote" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cast my vote" })).toHaveClass(
      "disabled:bg-cream-deep",
      "disabled:text-cocoa-soft",
      "disabled:opacity-100",
      "disabled:shadow-none",
    );
    expect(document.querySelector("form > .sticky")).toHaveClass("sticky");
  });

  test("shows the teal focus indicator on the ballot row when its radio is focused", () => {
    render(<VotePage pollId="pizza-night" />);

    const option = screen.getByLabelText("Detroit-style from Emmy’s");
    const row = option.closest("label");
    if (!row) throw new Error("Expected ballot row label");

    option.focus();

    expect(row).toHaveClass(
      "focus-within:outline-[3px]",
      "focus-within:outline-teal",
      "focus-within:outline-offset-2",
    );
  });

  test("gates the CTA until the voter has a name and choice, then restates the choice", async () => {
    const user = userEvent.setup();
    render(<VotePage pollId="pizza-night" />);
    const cast = screen.getByRole("button", { name: "Cast my vote" });

    await user.type(screen.getByLabelText("Your name"), " Priya ");
    expect(cast).toBeDisabled();
    await user.click(screen.getByLabelText("Detroit-style from Emmy’s"));

    expect(cast).toBeEnabled();
    expect(cast).toHaveAccessibleName(
      "Cast my vote for Detroit-style from Emmy’s",
    );
  });

  test("marks the selected face and tint with radio semantics", async () => {
    const user = userEvent.setup();
    render(<VotePage pollId="pizza-night" />);

    const faceGroup = screen.getByRole("radiogroup", { name: "Pick a face" });
    const tintGroup = screen.getByRole("radiogroup", { name: "Pick a colour" });
    const face = within(faceGroup).getByRole("radio", { name: "Face 1" });
    const tint = within(tintGroup).getByRole("radio", { name: "Peach" });
    await user.click(face);
    await user.click(tint);

    expect(face).toHaveAttribute("aria-checked", "true");
    expect(tint).toHaveAttribute("aria-checked", "true");
    expect(
      within(faceGroup).getByRole("radio", { name: "Face 2" }),
    ).toHaveAttribute("aria-checked", "false");
    expect(
      within(tintGroup).getByRole("radio", { name: "Teal" }),
    ).toHaveAttribute("aria-checked", "false");
  });

  test("shows exact validation errors and focuses the first invalid field", async () => {
    render(<VotePage pollId="pizza-night" />);

    const castForm = screen
      .getByRole("button", { name: "Cast my vote" })
      .closest("form");
    if (!castForm) throw new Error("Expected cast form");
    fireEvent.submit(castForm);

    expect(
      screen.getByText("Add a name so the crew knows who voted"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Pick an option before you cast"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Your name")).toHaveAttribute(
      "aria-describedby",
      "voter-name-error",
    );
    expect(screen.getByLabelText("Your name")).toHaveFocus();
  });

  test("focuses and traps the confirmation dialog, then restores CTA focus", async () => {
    const user = userEvent.setup();
    render(<VotePage pollId="pizza-night" />);
    await user.type(screen.getByLabelText("Your name"), "Priya");
    await user.click(screen.getByLabelText("Detroit-style from Emmy’s"));
    const cast = screen.getByRole("button", {
      name: "Cast my vote for Detroit-style from Emmy’s",
    });
    await user.click(cast);

    const dialog = screen.getByRole("dialog", { name: "Lock in your vote?" });
    const confirm = screen.getByRole("button", { name: "Yes, cast it" });
    const goBack = screen.getByRole("button", { name: "Go back" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(confirm).toHaveFocus();
    expect(document.querySelector('[data-slot="dialog-overlay"]')).toHaveClass(
      "bg-scrim",
    );

    await user.tab({ shift: true });
    expect(goBack).toHaveFocus();
    await user.tab();
    expect(confirm).toHaveFocus();
    await user.tab({ shift: true });
    expect(goBack).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(cast).toHaveFocus());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("preserves name and selection when casting fails", async () => {
    const user = userEvent.setup();
    mutateAsync.mockRejectedValue({ data: { code: "CONFLICT" } });
    render(<VotePage pollId="pizza-night" />);
    const name = screen.getByLabelText("Your name");
    await user.type(name, " Priya ");
    const option = screen.getByLabelText("Detroit-style from Emmy’s");
    await user.click(option);
    await user.click(screen.getByRole("button", { name: /Cast my vote for/ }));
    await user.click(screen.getByRole("button", { name: "Yes, cast it" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not cast your vote. Try again.",
    );
    expect(name).toHaveValue(" Priya ");
    expect(option).toBeChecked();
    expect(screen.getByRole("alert")).toHaveAttribute("aria-live", "polite");
  });

  test("closes the confirmation dialog from Go back and the backdrop", async () => {
    const user = userEvent.setup();
    render(<VotePage pollId="pizza-night" />);
    await user.type(screen.getByLabelText("Your name"), "Priya");
    await user.click(screen.getByLabelText("Detroit-style from Emmy’s"));
    const cast = screen.getByRole("button", { name: /Cast my vote for/ });

    await user.click(cast);
    await user.click(screen.getByRole("button", { name: "Go back" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cast).toHaveFocus();

    await user.click(cast);
    const overlay = document.querySelector('[data-slot="dialog-overlay"]');
    if (!overlay) throw new Error("Expected dialog overlay");
    await user.click(overlay);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cast).toHaveFocus();
  });

  test("after casting, focus lands on a personal confirmation above the race", async () => {
    const user = userEvent.setup();
    mutateAsync.mockResolvedValue({ pollId: "pizza-night", voteId: "vote-1" });
    queryState.refetch.mockImplementation(async () => {
      queryState.data = voted;
    });
    render(<VotePage pollId="pizza-night" />);
    await user.type(screen.getByLabelText("Your name"), "Sam");
    await user.click(screen.getByLabelText("Pepperoni from Slice House"));
    await user.click(screen.getByRole("button", { name: /Cast my vote for/ }));
    await user.click(screen.getByRole("button", { name: "Yes, cast it" }));

    const receipt = await screen.findByText("Vote counted, Sam");
    expect(
      screen.getByText("You picked Pepperoni from Slice House"),
    ).toBeInTheDocument();
    await waitFor(() => expect(receipt.closest("#vote-receipt")).toHaveFocus());
    expect(
      screen.getByRole("region", { name: "Leading option" }),
    ).toHaveTextContent("5 of 11 votes · ahead by 2");
  });

  test("confirms the vote and keeps fetching when the race does not load after a cast", async () => {
    const user = userEvent.setup();
    mutateAsync.mockResolvedValue({ pollId: "pizza-night", voteId: "vote-1" });
    queryState.refetch.mockResolvedValue({ isError: true });
    render(<VotePage pollId="pizza-night" />);
    await user.type(screen.getByLabelText("Your name"), "Sam");
    await user.click(screen.getByLabelText("Pepperoni from Slice House"));
    await user.click(screen.getByRole("button", { name: /Cast my vote for/ }));
    await user.click(screen.getByRole("button", { name: "Yes, cast it" }));

    const receipt = await screen.findByRole("heading", {
      name: "Vote counted, Sam",
    });
    expect(receipt).toHaveFocus();
    expect(
      screen.getByText("You picked Pepperoni from Slice House"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /cast my vote/i }),
    ).not.toBeInTheDocument();

    const options = vi.mocked(useQuery).mock.lastCall?.[0] as unknown as {
      refetchInterval: (query: { state: { data?: VotePageData } }) => unknown;
    };
    expect(options.refetchInterval({ state: { data } })).toBe(5000);
  });

  test("a returning voter sees their pick and the race, with no ballot", () => {
    queryState.data = voted;
    render(<VotePage pollId="pizza-night" />);

    expect(
      screen.getByText("You backed Pepperoni from Slice House"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Votes are final. The race is still on."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Leading option" }),
    ).toHaveTextContent("5 of 11 votes · ahead by 2");
    const pack = screen.getByRole("region", { name: "Other options" });
    expect(within(pack).getByText("Your vote")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /cast my vote/i }),
    ).not.toBeInTheDocument();
    expect(document.title).toBe(
      "You voted · Pizza night: what are we ordering? · Tiebreak",
    );
    expect(document.getElementById("vote-receipt")).not.toHaveFocus();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  test("tells the voter attribution waits for the close, and offers no creator controls", () => {
    queryState.data = voted;
    render(<VotePage pollId="pizza-night" />);

    expect(
      screen.getByText(/Who backed what stays hidden until voting closes/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /end voting/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Suggest something else" }),
    ).toBeInTheDocument();
  });

  test("the race has one polite live region, silent on load", () => {
    queryState.data = voted;
    const { container } = render(<VotePage pollId="pizza-night" />);

    const live = container.querySelectorAll('[aria-live="polite"]');
    expect(live).toHaveLength(1);
    expect(live[0]).toBeEmptyDOMElement();
  });

  test("keeps the race on screen when a background poll fails", () => {
    queryState.data = voted;
    queryState.isError = true;
    render(<VotePage pollId="pizza-night" />);

    expect(
      screen.getByRole("region", { name: "Leading option" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "This poll is missing." }),
    ).not.toBeInTheDocument();
  });

  test("renders the screen-14 missing poll state for a not-found query", () => {
    queryState.data = undefined;
    queryState.isError = true;
    queryState.error = { data: { code: "NOT_FOUND" } };

    render(<VotePage pollId="missing" />);

    expect(
      screen.getByRole("heading", { name: "This poll isn’t here." }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Poll not found · Tiebreak");
    expect(screen.getByRole("link", { name: "Tiebreak home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Try as guest" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Tiebreak" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Settled polls stay up for 30 days/),
    ).toBeInTheDocument();
    expect(screen.queryByText("Log in")).not.toBeInTheDocument();
  });

  test("polls only once the voter can see an open race", () => {
    queryState.data = data;
    render(<VotePage pollId="pizza-night" />);
    const options = vi.mocked(useQuery).mock.lastCall?.[0] as unknown as {
      refetchInterval: (query: { state: { data?: VotePageData } }) => unknown;
    };
    const interval = (value?: VotePageData) =>
      options.refetchInterval({ state: { data: value } });

    expect(interval(undefined)).toBe(false);
    expect(interval(data)).toBe(false);
    expect(interval(voted)).toBe(5000);
    expect(
      interval({ ...voted, poll: { ...voted.poll, status: "settled" } }),
    ).toBe(false);
  });

  test("copies the link and says so", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(navigator.clipboard, "writeText").mockImplementation(writeText);
    queryState.data = voted;
    render(<VotePage pollId="pizza-night" />);

    await user.click(screen.getByRole("button", { name: /Copy link/ }));

    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(await screen.findByText("Link copied")).toBeInTheDocument();
  });

  test("uses the handoff today status copy for a closing time today", () => {
    const closesAt = new Date();
    closesAt.setHours(19, 0, 0, 0);
    queryState.data = {
      ...data,
      poll: { ...data.poll, closesAt: closesAt.toISOString() },
    };
    render(<VotePage pollId="pizza-night" />);

    expect(
      screen.getByText("Voting open · closes today 7:00 PM"),
    ).toBeInTheDocument();
  });

  test("renders a settled poll as a live announced closed state without a ballot", () => {
    queryState.data = {
      ...data,
      poll: { ...data.poll, status: "settled" },
    };
    render(<VotePage pollId="pizza-night" />);

    expect(
      screen.getByRole("heading", { name: "Voting has closed." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "This poll is no longer accepting votes.",
    );
    expect(screen.queryByLabelText("Your name")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Cast my vote/ }),
    ).not.toBeInTheDocument();
  });

  test("shows the settled reveal to a returning voter", () => {
    queryState.data = {
      ...voted,
      poll: { ...voted.poll, status: "settled" },
      reveal: settledReveal,
    };
    render(<VotePage pollId="pizza-night" />);

    expect(
      screen.getByRole("heading", { name: "It’s settled." }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Winning option" }),
    ).toHaveTextContent("Pepperoni from Slice House");
    expect(
      screen.queryByRole("button", { name: /cast my vote/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /suggest/i }),
    ).not.toBeInTheDocument();
  });

  test("sends a settled latecomer to the shared reveal without a ballot", () => {
    queryState.data = {
      ...data,
      poll: { ...data.poll, status: "settled" },
      reveal: {
        ...settledReveal,
        viewer: { backedOptionIds: [], isLatecomer: true },
      },
    };
    render(<VotePage pollId="pizza-night" />);

    expect(
      screen.getByRole("heading", { name: "It’s settled." }),
    ).toBeInTheDocument();
    expect(screen.getByText("You didn’t vote this time.")).toBeInTheDocument();
    expect(
      screen.queryByRole("radiogroup", { name: "Pick a face" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /cast my vote/i }),
    ).not.toBeInTheDocument();
  });

  test("offers suggestions only when the creator enabled them", () => {
    queryState.data = data;
    const { unmount } = render(<VotePage pollId="pizza-night" />);
    expect(
      screen.getByRole("button", { name: "Suggest something else" }),
    ).toBeInTheDocument();
    unmount();

    queryState.data = {
      ...data,
      poll: { ...data.poll, suggestionsEnabled: false },
    };
    render(<VotePage pollId="pizza-night" />);
    expect(
      screen.queryByRole("button", { name: "Suggest something else" }),
    ).not.toBeInTheDocument();
  });
});
