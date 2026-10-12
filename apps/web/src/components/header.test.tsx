import { cleanup, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import Header from "./header";

const usePathname = vi.hoisted(() => vi.fn());
const useSearchParams = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname,
  useSearchParams,
}));

vi.mock("next/link", () => ({
  default: ({ children, ...props }: React.ComponentProps<"a">) => (
    <a {...props}>{children}</a>
  ),
}));

vi.mock("./user-menu", () => ({
  default: () => <div data-testid="user-menu" />,
}));

describe("Header", () => {
  beforeEach(() => {
    useSearchParams.mockReturnValue(new URLSearchParams());
  });

  afterEach(() => {
    cleanup();
    useSearchParams.mockReturnValue(new URLSearchParams());
  });

  test.each(["/", "/login", "/signup", "/p/pizza-night", "/nope"])(
    "renders nothing on %s",
    (pathname) => {
      usePathname.mockReturnValue(pathname);

      const { container } = render(<Header />);

      expect(container).toBeEmptyDOMElement();
    },
  );

  test("server-renders the banner on creator routes and nothing on vote routes", () => {
    usePathname.mockReturnValue("/polls/pizza-night");
    expect(renderToString(<Header />)).toMatch(/^<header/);

    usePathname.mockReturnValue("/p/x");
    expect(renderToString(<Header />)).toBe("");
  });

  test("leaves the skip link to the layout, outside its Suspense boundary", () => {
    usePathname.mockReturnValue("/polls/pizza-night");

    render(<Header />);

    expect(
      screen.queryByRole("link", { name: "Skip to content" }),
    ).not.toBeInTheDocument();
  });

  test("marks My polls as the current page on the dashboard", () => {
    usePathname.mockReturnValue("/dashboard");

    render(<Header />);

    const nav = screen.getByRole("navigation", { name: "Dashboard" });
    expect(nav).toHaveClass("hidden", "sm:flex");
    expect(within(nav).getByRole("link", { name: "My polls" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Closed" })).toHaveAttribute(
      "href",
      "#settled",
    );
    expect(screen.getByRole("link", { name: "New poll" })).toHaveAttribute(
      "href",
      "/polls/new",
    );
    expect(screen.getByTestId("user-menu")).toBeInTheDocument();
  });

  test.each([
    { pathname: "/polls/new", newPoll: false },
    { pathname: "/polls/pizza-night", newPoll: true },
  ])(
    "links back to the dashboard at every width on $pathname",
    ({ pathname, newPoll }) => {
      usePathname.mockReturnValue(pathname);

      render(<Header />);

      expect(
        screen.getByRole("link", { name: "Tiebreak home" }),
      ).toHaveAttribute("href", "/");
      const nav = screen.getByRole("navigation", { name: "Dashboard" });
      expect(nav).not.toHaveClass("hidden");
      const myPolls = within(nav).getByRole("link", { name: "My polls" });
      expect(myPolls).toHaveAttribute("href", "/dashboard");
      expect(myPolls).not.toHaveAttribute("aria-current");
      expect(myPolls).not.toHaveClass("hidden");
      const closed = within(nav).getByRole("link", { name: "Closed" });
      expect(closed).toHaveAttribute("href", "/dashboard#settled");
      expect(closed).toHaveClass("hidden", "sm:inline-flex");
      expect(screen.queryAllByRole("link", { name: "New poll" })).toHaveLength(
        newPoll ? 1 : 0,
      );
      expect(screen.getByTestId("user-menu")).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: /^(Home|Dashboard)$/ }),
      ).not.toBeInTheDocument();
    },
  );

  test("does not render creator navigation for guest dashboard mode", () => {
    usePathname.mockReturnValue("/dashboard");
    useSearchParams.mockReturnValue(new URLSearchParams("guest=1"));

    render(<Header />);

    expect(
      screen.queryByRole("link", { name: "New poll" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Dashboard" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Dashboard" }),
    ).not.toBeInTheDocument();
  });
});
