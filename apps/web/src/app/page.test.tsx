import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import Home from "./page";

describe("landing page", () => {
  test("explains Tiebreak and exposes both guest entry points", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Stop the group chat going in circles",
    );
    const guestLinks = screen.getAllByRole("link", { name: /try as guest/i });
    expect(guestLinks).toHaveLength(2);
    for (const link of guestLinks) {
      expect(link).toHaveAttribute("href", "/dashboard?guest=1");
    }
    expect(
      screen.getAllByRole("link", { name: /^sign up$/i })[0],
    ).toHaveAttribute("href", "/signup");
    expect(screen.getByRole("link", { name: /^log in$/i })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      screen.queryByText(/testimonial|press|trusted by/i),
    ).not.toBeInTheDocument();
  });
});
