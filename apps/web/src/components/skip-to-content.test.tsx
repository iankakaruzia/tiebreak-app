import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SkipToContent } from "./skip-to-content";

const usePathname = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ usePathname }));

describe("SkipToContent", () => {
  afterEach(cleanup);

  test.each([
    "/dashboard",
    "/polls/new",
    "/polls/pizza-night",
    "/p/pizza-night",
    "/login",
    "/signup",
    "/nope",
  ])("links to the main content on %s", (pathname) => {
    usePathname.mockReturnValue(pathname);

    render(<SkipToContent />);

    expect(
      screen.getByRole("link", { name: "Skip to content" }),
    ).toHaveAttribute("href", "#main-content");
  });

  test("leaves the landing page to its own skip link", () => {
    usePathname.mockReturnValue("/");

    const { container } = render(<SkipToContent />);

    expect(container).toBeEmptyDOMElement();
  });
});
