import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import GuestDashboard from "./guest-dashboard";

describe("GuestDashboard", () => {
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
});
