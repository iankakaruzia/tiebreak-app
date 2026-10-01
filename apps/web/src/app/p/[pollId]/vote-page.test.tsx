import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

const queryState = vi.hoisted(() => ({
  data: undefined as VotePageData | undefined,
  isPending: false,
  isError: false,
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
      getVotePage: { queryOptions: () => ({}) },
      castVote: { mutationOptions: () => ({}) },
    },
  },
}));

import VotePage from "./vote-page";

type VotePageData = {
  alreadyVoted: boolean;
  poll: {
    id: string;
    creatorName: string;
    title: string;
    suggestionsEnabled: boolean;
    status: "open" | "settled";
    closesAt: string;
    options: Array<{ id: string; label: string; displayOrder: number }>;
  };
};

const data: VotePageData = {
  alreadyVoted: false,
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

describe("VotePage", () => {
  afterEach(() => {
    cleanup();
    queryState.data = data;
    queryState.isPending = false;
    queryState.isError = false;
    mutationState.isPending = false;
    mutateAsync.mockReset();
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
      screen.getAllByRole("radio", { name: /peach|teal|butter|lilac/i }),
    ).toHaveLength(4);
    const optionGroup = screen.getByRole("group", { name: "Pick one" });
    expect(optionGroup).toBeInTheDocument();
    expect(within(optionGroup).getAllByRole("radio")).toHaveLength(4);
    expect(
      within(optionGroup)
        .getAllByRole("radio")
        .every((radio) => !(radio as HTMLInputElement).checked),
    ).toBe(true);
    expect(screen.getByRole("button", { name: "Cast my vote" })).toBeDisabled();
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

    await user.tab({ shift: true });
    expect(goBack).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(cast).toHaveFocus());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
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

  test("renders cast success after the mutation succeeds", async () => {
    const user = userEvent.setup();
    mutateAsync.mockResolvedValue({ pollId: "pizza-night", voteId: "vote-1" });
    render(<VotePage pollId="pizza-night" />);
    await user.type(screen.getByLabelText("Your name"), "Priya");
    await user.click(screen.getByLabelText("Detroit-style from Emmy’s"));
    await user.click(screen.getByRole("button", { name: /Cast my vote for/ }));
    await user.click(screen.getByRole("button", { name: "Yes, cast it" }));

    expect(
      await screen.findByRole("heading", { name: "Your vote is in." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Detroit-style from Emmy’s")).toBeInTheDocument();
  });

  test("renders the already-voted state without a second ballot", () => {
    queryState.data = { ...data, alreadyVoted: true };
    render(<VotePage pollId="pizza-night" />);

    expect(
      screen.getByRole("heading", { name: "You already voted." }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Your name")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Cast my vote/ }),
    ).not.toBeInTheDocument();
  });
});
