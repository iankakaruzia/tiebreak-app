import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import CreatePoll from "./create-poll";

describe("CreatePoll", () => {
  afterEach(cleanup);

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

  test("shows inline validation and focuses the first invalid field", () => {
    render(<CreatePoll />);
    const title = screen.getByLabelText("What are you deciding?");

    fireEvent.submit(screen.getByRole("button", { name: "Create poll" }));

    expect(screen.getByText("Add a question first.")).toBeInTheDocument();
    expect(title).toHaveAttribute("aria-describedby", "poll-title-error");
    expect(title).toHaveFocus();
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
});
