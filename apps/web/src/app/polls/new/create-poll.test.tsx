import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

const mutateAsync = vi.hoisted(() => vi.fn());
const mutationState = vi.hoisted(() => ({
  isPending: false,
}));
const useMutation = vi.hoisted(() =>
  vi.fn(() => ({ mutateAsync, ...mutationState })),
);

vi.mock("@tanstack/react-query", () => ({ useMutation }));

vi.mock("@/utils/trpc", () => ({
  trpc: {
    polls: {
      create: {
        mutationOptions: () => ({}),
      },
    },
  },
}));

import CreatePoll from "./create-poll";

describe("CreatePoll", () => {
  afterEach(() => {
    cleanup();
    mutateAsync.mockReset();
    mutationState.isPending = false;
  });

  function fillValidPoll() {
    fireEvent.change(screen.getByLabelText("What are you deciding?"), {
      target: { value: "Dinner" },
    });
    fireEvent.change(screen.getByLabelText("Option 1"), {
      target: { value: "Pizza" },
    });
    fireEvent.change(screen.getByLabelText("Option 2"), {
      target: { value: "Salad" },
    });
  }

  test("renders the labelled required fields and poll controls", () => {
    render(<CreatePoll />);

    expect(
      screen.getByRole("heading", { name: "New poll" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("What are you deciding?")).toBeRequired();
    expect(screen.getByLabelText("Option 1")).toBeRequired();
    expect(screen.getByLabelText("Option 2")).toBeRequired();
    expect(screen.getByLabelText("Closing date")).toBeRequired();
    expect(screen.getByLabelText("Closing time")).toBeRequired();
    expect(screen.getByRole("radio", { name: "One vote each" })).toBeChecked();
    expect(
      screen.getByRole("radio", { name: "Pick up to N" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("switch", { name: "Let voters suggest options" }),
    ).toHaveAttribute("aria-checked", "true");
  });

  test("renders the framed create shell with navigation and avatar", () => {
    render(<CreatePoll />);

    expect(
      screen.getByRole("navigation", { name: "Poll creation" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Tiebreak home" }),
    ).toHaveTextContent("Tiebreak");
    expect(
      screen.getByRole("img", { name: "Your account" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("poll-create-frame")).toHaveClass(
      "border-cocoa",
      "bg-cream",
    );
  });

  test("provides a skip link to the create page main content", () => {
    render(<CreatePoll />);

    expect(
      screen.getByRole("link", { name: "Skip to content" }),
    ).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  test("adds an option and removes it without allowing fewer than two", () => {
    render(<CreatePoll />);

    expect(
      screen.getByRole("button", { name: "Remove option 1" }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Add an option" }));

    expect(screen.getByLabelText("Option 3")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove option 3" }),
    ).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Remove option 3" }));

    expect(screen.queryByLabelText("Option 3")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove option 1" }),
    ).toBeDisabled();
  });

  test("switches between single vote and pick-up-to-N modes", () => {
    render(<CreatePoll />);

    fireEvent.click(screen.getByRole("radio", { name: "Pick up to N" }));

    expect(screen.getByRole("radio", { name: "Pick up to N" })).toBeChecked();
    expect(screen.getByLabelText("Maximum picks")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "One vote each" }));

    expect(screen.queryByLabelText("Maximum picks")).not.toBeInTheDocument();
  });

  test("toggles the suggestions switch", () => {
    render(<CreatePoll />);
    const suggestions = screen.getByRole("switch", {
      name: "Let voters suggest options",
    });

    fireEvent.click(suggestions);

    expect(suggestions).toHaveAttribute("aria-checked", "false");
  });

  test("keeps keyboard focus visible on form controls", () => {
    render(<CreatePoll />);

    expect(screen.getByLabelText("What are you deciding?")).toHaveClass(
      "focus-visible:outline-[3px]",
      "focus-visible:outline-teal",
    );
    expect(screen.getByRole("button", { name: "Add an option" })).toHaveClass(
      "focus-visible:outline-[3px]",
    );
    expect(screen.getByRole("button", { name: "Remove option 1" })).toHaveClass(
      "focus-visible:outline-[3px]",
    );
    expect(
      screen.getByRole("switch", { name: "Let voters suggest options" }),
    ).toHaveClass("focus-visible:outline-[3px]");
    expect(
      screen.getByRole("radio", { name: "One vote each" }).parentElement,
    ).toHaveClass("focus-within:outline-[3px]");
  });

  test("shows inline validation and focuses the first invalid field", () => {
    render(<CreatePoll />);
    const title = screen.getByLabelText("What are you deciding?");

    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));

    expect(screen.getByText("Add a question first.")).toBeInTheDocument();
    expect(title).toHaveAttribute("aria-describedby", "poll-title-error");
    expect(title).toHaveFocus();
    expect(title).toHaveClass("aria-invalid:border-[3px]");
  });

  test("shows required errors and focuses the missing closing date", () => {
    render(<CreatePoll />);
    fireEvent.change(screen.getByLabelText("What are you deciding?"), {
      target: { value: "Dinner" },
    });
    fireEvent.change(screen.getByLabelText("Option 1"), {
      target: { value: "Pizza" },
    });
    fireEvent.change(screen.getByLabelText("Option 2"), {
      target: { value: "Salad" },
    });
    fireEvent.change(screen.getByLabelText("Closing date"), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByLabelText("Closing time"), {
      target: { value: "" },
    });

    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));

    expect(screen.getByText("Choose a closing date.")).toBeInTheDocument();
    expect(screen.getByText("Choose a closing time.")).toBeInTheDocument();
    expect(screen.getByLabelText("Closing date")).toHaveFocus();
  });

  test("caps options at ten and exposes a focusable options group", () => {
    render(<CreatePoll />);
    const addOption = screen.getByRole("button", { name: "Add an option" });

    for (let count = 0; count < 8; count += 1) {
      fireEvent.click(addOption);
    }

    expect(screen.getByText("10 of 10 · minimum 2")).toBeInTheDocument();
    expect(addOption).toBeDisabled();
    expect(screen.getByRole("group", { name: "Options" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });

  test("validates duplicate options, a past closing time, and the pick limit", () => {
    render(<CreatePoll />);
    fireEvent.change(screen.getByLabelText("What are you deciding?"), {
      target: { value: "Dinner" },
    });
    fireEvent.change(screen.getByLabelText("Option 1"), {
      target: { value: "Pizza" },
    });
    fireEvent.change(screen.getByLabelText("Option 2"), {
      target: { value: "pizza" },
    });
    fireEvent.change(screen.getByLabelText("Closing date"), {
      target: { value: "2020-01-01" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "Pick up to N" }));
    fireEvent.change(screen.getByLabelText("Maximum picks"), {
      target: { value: "3" },
    });

    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));

    expect(screen.getAllByText("Options must be unique.")).toHaveLength(2);
    expect(screen.getAllByText("Choose a future closing time.")).toHaveLength(
      2,
    );
    expect(
      screen.getByText(/The pick limit cannot exceed the options/),
    ).toBeInTheDocument();
  });

  test("renders the share state from the create mutation result", async () => {
    mutateAsync.mockResolvedValue({
      id: "poll-123",
      title: "Dinner",
      shareUrl: "https://tiebreak.app/p/poll-123",
      closesAt: "2026-10-01T19:00:00.000Z",
    });
    render(<CreatePoll />);
    fillValidPoll();

    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));

    expect(await screen.findByText("Poll created")).toBeInTheDocument();
    expect(screen.getByText("Dinner")).toBeInTheDocument();
    expect(screen.getByText("Paste this into the chat.")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveClass("pt-14", "pb-16");
    expect(screen.getByTestId("poll-created-icon").tagName).toBe("svg");
    expect(
      screen.getByRole("button", { name: "Copy link" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("copy-link-icon").tagName).toBe("svg");
  });

  test("disables create and ignores repeated submits while creation is pending", async () => {
    let resolveMutation!: (value: {
      title: string;
      shareUrl: string;
      closesAt: string;
    }) => void;
    mutateAsync.mockReturnValue(
      new Promise((resolve) => {
        resolveMutation = resolve;
      }),
    );
    render(<CreatePoll />);
    fillValidPoll();
    const submit = screen.getByRole("button", { name: "Create poll" });

    fireEvent.submit(submit);
    fireEvent.submit(submit);

    expect(submit).toBeDisabled();
    expect(mutateAsync).toHaveBeenCalledOnce();

    resolveMutation({
      title: "Dinner",
      shareUrl: "https://tiebreak.app/p/poll-123",
      closesAt: "2026-10-01T19:00:00.000Z",
    });
    expect(await screen.findByText("Poll created")).toBeInTheDocument();
  });

  test("keeps the draft and offers a retry after creation fails", async () => {
    mutateAsync.mockRejectedValueOnce(new Error("network failure"));
    render(<CreatePoll />);
    fillValidPoll();

    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));

    expect(
      await screen.findByRole("alert", {
        name: "Poll creation failed",
      }),
    ).toHaveTextContent("Could not create your poll. Try again.");
    expect(screen.getByLabelText("What are you deciding?")).toHaveValue(
      "Dinner",
    );
    expect(
      screen.getByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();

    mutateAsync.mockResolvedValueOnce({
      title: "Dinner",
      shareUrl: "https://tiebreak.app/p/poll-123",
      closesAt: "2026-10-01T19:00:00.000Z",
    });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Poll created")).toBeInTheDocument();
    expect(mutateAsync).toHaveBeenCalledTimes(2);
  });

  test("copies the full returned URL while the URL bar is visually truncated", async () => {
    const shareUrl = "https://tiebreak.app/p/poll-123-with-a-long-share-token";
    mutateAsync.mockResolvedValue({
      id: "poll-123",
      title: "Dinner",
      shareUrl,
      closesAt: "2026-10-01T19:00:00.000Z",
    });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<CreatePoll />);
    fillValidPoll();
    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));

    const url = await screen.findByTestId("poll-share-url");
    expect(url).toHaveTextContent(shareUrl);
    expect(url).toHaveClass("truncate");

    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(shareUrl));
  });

  test("wraps a long title and uses bright tangerine for Copy link", async () => {
    mutateAsync.mockResolvedValue({
      id: "poll-123",
      title: "AReallyLongUnbrokenPollTitleThatMustNotOverflowAtPhoneWidth",
      shareUrl: "https://tiebreak.app/p/poll-123",
      closesAt: "2026-10-01T19:00:00.000Z",
    });
    render(<CreatePoll />);
    fillValidPoll();
    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));

    expect(
      await screen.findByRole("heading", {
        name: "AReallyLongUnbrokenPollTitleThatMustNotOverflowAtPhoneWidth",
      }),
    ).toHaveClass("break-words");
    expect(screen.getByRole("button", { name: "Copy link" })).toHaveClass(
      "bg-tangerine",
    );
  });

  test("announces Link copied only after a successful clipboard write", async () => {
    mutateAsync.mockResolvedValue({
      id: "poll-123",
      title: "Dinner",
      shareUrl: "https://tiebreak.app/p/poll-123",
      closesAt: "2026-10-01T19:00:00.000Z",
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    render(<CreatePoll />);
    fillValidPoll();
    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));
    await screen.findByRole("button", { name: "Copy link" });

    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Link copied");
  });

  test("does not announce Link copied when the clipboard write fails", async () => {
    const shareUrl = "https://tiebreak.app/p/poll-123";
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    mutateAsync.mockResolvedValue({
      id: "poll-123",
      title: "Dinner",
      shareUrl,
      closesAt: "2026-10-01T19:00:00.000Z",
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<CreatePoll />);
    fillValidPoll();
    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));
    const copyLink = await screen.findByRole("button", { name: "Copy link" });

    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(shareUrl));
    expect(screen.getByRole("status")).toHaveTextContent("");
    copyLink.focus();
    expect(copyLink).toHaveFocus();
  });

  test("keeps Copy link keyboard focusable and activates it from the keyboard", async () => {
    const user = userEvent.setup();
    const shareUrl = "https://tiebreak.app/p/poll-123";
    const writeText = vi.fn().mockResolvedValue(undefined);
    mutateAsync.mockResolvedValue({
      id: "poll-123",
      title: "Dinner",
      shareUrl,
      closesAt: "2026-10-01T19:00:00.000Z",
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<CreatePoll />);
    fillValidPoll();
    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));
    const copyLink = await screen.findByRole("button", { name: "Copy link" });

    copyLink.focus();
    expect(copyLink).toHaveFocus();
    await user.keyboard("{Enter}");

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(shareUrl));
    expect(await screen.findByRole("status")).toHaveTextContent("Link copied");

    writeText.mockClear();
    await user.keyboard(" ");

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(shareUrl));
    expect(screen.getByRole("status")).toHaveTextContent("Link copied");
  });

  test("provides navigation back to the dashboard", async () => {
    mutateAsync.mockResolvedValue({
      id: "poll-123",
      title: "Dinner",
      shareUrl: "https://tiebreak.app/p/poll-123",
      closesAt: "2026-10-01T19:00:00.000Z",
    });
    render(<CreatePoll />);
    fillValidPoll();
    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));

    expect(
      await screen.findByRole("link", { name: "Back to dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
  });
});
