import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import Dashboard from "./dashboard";
import DashboardPage from "./page";

const getSession = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() => vi.fn());

vi.mock("../../services", () => ({
  auth: { api: { getSession } },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}));

vi.mock("next/navigation", () => ({ redirect }));

describe("DashboardPage", () => {
  beforeEach(() => {
    getSession.mockReset();
    redirect.mockReset();
  });

  test("renders the guest dashboard without checking a session", async () => {
    render(
      await DashboardPage({ searchParams: Promise.resolve({ guest: "1" }) }),
    );

    expect(
      screen.getByRole("heading", { name: /morgan's polls/i }),
    ).toBeInTheDocument();
    expect(getSession).not.toHaveBeenCalled();
  });

  test("redirects logged-out creator traffic to login", async () => {
    getSession.mockResolvedValue(null);
    redirect.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });

    await expect(
      DashboardPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("NEXT_REDIRECT");

    expect(redirect).toHaveBeenCalledWith("/login");
  });

  test("renders the creator dashboard without the legacy wrapper", async () => {
    getSession.mockResolvedValue({ user: { name: "Morgan" } });

    const result = await DashboardPage({ searchParams: Promise.resolve({}) });

    expect(result).toEqual(
      expect.objectContaining({
        type: Dashboard,
      }),
    );
  });
});
