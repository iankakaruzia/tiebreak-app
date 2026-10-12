import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import GuestDashboard from "./guest-dashboard";

describe("GuestDashboard", () => {
  afterEach(cleanup);

  test("shows Morgan's seeded polls as read-only sample content", () => {
    render(<GuestDashboard />);

    expect(
      screen.getByRole("heading", { name: /morgan's polls/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/pizza night/i)).toBeInTheDocument();
    expect(screen.getByText(/friday film club/i)).toBeInTheDocument();
    expect(screen.getByText(/birthday brunch/i)).toBeInTheDocument();
    expect(screen.getByText(/meal out/i)).toBeInTheDocument();
    expect(screen.getByText(/lake weekend/i)).toBeInTheDocument();
    expect(screen.getByText(/guest sample/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /new poll/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /end voting/i }),
    ).not.toBeInTheDocument();
  });

  test("is the skip target of the layout's skip link", () => {
    render(<GuestDashboard />);

    expect(
      screen.queryByRole("link", { name: "Skip to content" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1");
  });
});
