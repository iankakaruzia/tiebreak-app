import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import Header from "./header";

const usePathname = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname,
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
  afterEach(cleanup);

  test.each(["/login", "/signup"])(
    "does not render the scaffold on %s",
    (pathname) => {
      usePathname.mockReturnValue(pathname);

      render(<Header />);

      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    },
  );

  test("renders the scaffold outside auth routes", () => {
    usePathname.mockReturnValue("/dashboard");

    render(<Header />);

    expect(screen.getByRole("navigation")).toBeInTheDocument();
  });
});
