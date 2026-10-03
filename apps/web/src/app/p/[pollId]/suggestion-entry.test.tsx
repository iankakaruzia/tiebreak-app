import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

const mutateAsync = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-query", () => ({
  useMutation: vi.fn(() => ({ mutateAsync, isPending: false })),
}));
vi.mock("@/utils/trpc", () => ({
  trpc: { polls: { suggest: { mutationOptions: () => ({}) } } },
}));

import { SuggestionEntry } from "./suggestion-entry";

function Harness({
  initialName = "Priya",
  pendingLabel = null,
}: {
  initialName?: string;
  pendingLabel?: string | null;
}) {
  const [name, setName] = useState(initialName);
  return (
    <SuggestionEntry
      pollId="pizza-night"
      voterToken="t-priya"
      creatorName="Morgan"
      name={name}
      onNameChange={setName}
      avatar={{ seed: "Priya", tint: "f8c9b9" }}
      pendingLabel={pendingLabel}
    />
  );
}

const trigger = () =>
  screen.getByRole("button", { name: "Suggest something else" });
const idea = () => screen.getByLabelText("Your idea");
const send = () => screen.getByRole("button", { name: "Send suggestion" });

describe("SuggestionEntry", () => {
  afterEach(() => {
    cleanup();
    mutateAsync.mockReset();
  });

  test("opens a labelled modal with focus on the idea field", async () => {
    render(<Harness />);
    await userEvent.click(trigger());

    const dialog = screen.getByRole("dialog", {
      name: "Suggest something else",
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    await waitFor(() => expect(idea()).toHaveFocus());
    expect(screen.getByLabelText("Your name")).toHaveValue("Priya");
  });

  test("caps the name at the length the server accepts", async () => {
    render(<Harness initialName="" />);
    await userEvent.click(trigger());
    await userEvent.type(screen.getByLabelText("Your name"), "x".repeat(65));

    expect(screen.getByLabelText("Your name")).toHaveValue("x".repeat(60));
  });

  test("keeps Send disabled until the idea and the name are filled", async () => {
    render(<Harness initialName="" />);
    await userEvent.click(trigger());

    expect(send()).toBeDisabled();
    await userEvent.type(idea(), "Tacos");
    expect(send()).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Your name"), "Priya");
    expect(send()).toBeEnabled();
  });

  test("traps Tab inside the dialog", async () => {
    render(<Harness />);
    await userEvent.click(trigger());
    await waitFor(() => expect(idea()).toHaveFocus());
    const dialog = screen.getByRole("dialog");

    for (let press = 0; press < 6; press += 1) {
      await userEvent.tab();
      await waitFor(() =>
        expect(dialog).toContainElement(document.activeElement as HTMLElement),
      );
    }
  });

  test.each([
    ["Escape", () => userEvent.keyboard("{Escape}")],
    [
      "Cancel",
      () => userEvent.click(screen.getByRole("button", { name: "Cancel" })),
    ],
  ])(
    "%s closes the dialog and returns focus to the trigger",
    async (_name, close) => {
      render(<Harness />);
      await userEvent.click(trigger());
      await waitFor(() => expect(idea()).toHaveFocus());
      await close();

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      await waitFor(() => expect(trigger()).toHaveFocus());
      expect(mutateAsync).not.toHaveBeenCalled();
    },
  );

  test("sends the suggestion, announces it, and moves focus to the waiting line", async () => {
    mutateAsync.mockResolvedValue({ optionId: "o-1", label: "Tacos" });
    render(<Harness />);
    await userEvent.click(trigger());
    await userEvent.type(idea(), "  Tacos ");
    await userEvent.click(send());

    expect(mutateAsync).toHaveBeenCalledWith({
      pollId: "pizza-night",
      label: "Tacos",
      voterName: "Priya",
      voterAvatar: { seed: "Priya", tint: "f8c9b9" },
      voterToken: "t-priya",
    });
    const waiting = await screen.findByText(
      "Your suggestion “Tacos” is waiting on Morgan.",
    );
    await waitFor(() => expect(waiting).toHaveFocus());
    expect(screen.getByRole("status")).toHaveTextContent(
      "Suggestion sent. Morgan decides if it joins the ballot.",
    );
    expect(
      screen.queryByRole("button", { name: "Suggest something else" }),
    ).not.toBeInTheDocument();
  });

  test("keeps the draft and shows the server's reason when a send is refused", async () => {
    mutateAsync.mockRejectedValue({
      data: { code: "CONFLICT" },
      message: "That one is already on the ballot.",
    });
    render(<Harness />);
    await userEvent.click(trigger());
    await userEvent.type(idea(), "Pizza");
    await userEvent.click(send());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That one is already on the ballot.",
    );
    expect(idea()).toHaveValue("Pizza");
  });

  test("clears a previous error when the dialog is reopened", async () => {
    mutateAsync.mockRejectedValue(new Error("ECONNRESET"));
    render(<Harness />);
    await userEvent.click(trigger());
    await userEvent.type(idea(), "Tacos");
    await userEvent.click(send());
    await screen.findByRole("alert");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await userEvent.click(trigger());

    await waitFor(() => expect(idea()).toHaveFocus());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("shows a generic message for an unexpected failure", async () => {
    mutateAsync.mockRejectedValue(new Error("ECONNRESET"));
    render(<Harness />);
    await userEvent.click(trigger());
    await userEvent.type(idea(), "Tacos");
    await userEvent.click(send());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not send your suggestion. Try again.",
    );
  });

  test("shows the waiting line instead of the trigger for a returning suggester", () => {
    render(<Harness pendingLabel="Just order salads" />);

    expect(
      screen.getByText(
        "Your suggestion “Just order salads” is waiting on Morgan.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Suggest something else" }),
    ).not.toBeInTheDocument();
  });
});
