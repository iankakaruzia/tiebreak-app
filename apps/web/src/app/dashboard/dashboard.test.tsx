import { render, screen } from "@testing-library/react";
import type { DashboardViewModel } from "@tiebreak-app/api/dashboard";
import { beforeEach, describe, expect, test, vi } from "vitest";

import Dashboard from "./dashboard";

const useQuery = vi.hoisted(() => vi.fn());
const queryOptions = vi.hoisted(() =>
  vi.fn(() => ({ queryKey: ["dashboard"] })),
);

vi.mock("@tanstack/react-query", () => ({ useQuery }));
vi.mock("@/utils/trpc", () => ({ trpc: { dashboard: { queryOptions } } }));

const empty: DashboardViewModel = {
  open: [],
  settled: [],
  featured: null,
  counts: { open: 0, settled: 0 },
};

describe("Dashboard", () => {
  beforeEach(() => {
    useQuery.mockReset();
    queryOptions.mockClear();
  });

  test("renders a handoff-sized loading skeleton without a spinner", () => {
    useQuery.mockReturnValue({
      isPending: true,
      isError: false,
      data: undefined,
    });

    render(<Dashboard session={{ user: { name: "Morgan" } } as never} />);

    expect(screen.getByLabelText("Loading your polls")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(queryOptions).toHaveBeenCalledTimes(1);
  });

  test("renders the empty dashboard from the protected query", () => {
    useQuery.mockReturnValue({ isPending: false, isError: false, data: empty });

    render(<Dashboard session={{ user: { name: "Morgan" } } as never} />);

    expect(
      screen.getByRole("heading", { name: "Call it for the crew." }),
    ).toBeInTheDocument();
  });

  test("renders an accessible query error", () => {
    useQuery.mockReturnValue({
      isPending: false,
      isError: true,
      data: undefined,
    });

    render(<Dashboard session={{ user: { name: "Morgan" } } as never} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Your polls could not load. Try again.",
    );
  });
});
