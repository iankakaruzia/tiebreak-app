import { cleanup, render, screen } from "@testing-library/react";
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
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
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

  test.each(["/login", "/signup"])(
    "does not render the scaffold on %s",
    (pathname) => {
      usePathname.mockReturnValue(pathname);

      render(<Header />);

      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    },
  );

  test("does not render the scaffold on public vote routes", () => {
    usePathname.mockReturnValue("/p/pizza-night");

    render(<Header />);

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  test("renders a stable empty server fallback before the pathname mounts", () => {
    usePathname.mockReturnValue("/dashboard");

    expect(renderToString(<Header />)).toBe("");
  });

  test("renders the scaffold outside auth routes", () => {
    usePathname.mockReturnValue("/dashboard");

    render(<Header />);

    expect(screen.getByRole("navigation")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "New poll" })).toHaveAttribute(
      "href",
      "/polls/new",
    );
  });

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
