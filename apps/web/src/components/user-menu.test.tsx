import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { authClient } from "@/lib/auth-client";

import UserMenu from "./user-menu";

const push = vi.fn();

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: vi.fn(),
    signOut: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const useSession = vi.mocked(authClient.useSession);
const signOut = vi.mocked(authClient.signOut);

describe("UserMenu", () => {
  afterEach(cleanup);

  beforeEach(() => {
    push.mockReset();
    signOut.mockReset();
  });

  test("redirects to login after signing out", () => {
    useSession.mockReturnValue({
      data: {
        user: {
          id: "user-id",
          createdAt: new Date(),
          updatedAt: new Date(),
          name: "Morgan",
          email: "morgan@example.com",
          emailVerified: true,
        },
        session: {
          id: "session-id",
          createdAt: new Date(),
          updatedAt: new Date(),
          userId: "user-id",
          token: "token",
          expiresAt: new Date(),
        },
      },
      isPending: false,
      isRefetching: false,
      error: null,
      refetch: vi.fn(),
    });

    render(<UserMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Morgan" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Sign Out" }));

    expect(signOut).toHaveBeenCalledWith({
      fetchOptions: expect.objectContaining({
        onSuccess: expect.any(Function),
      }),
    });

    const signOutOptions = signOut.mock.calls[0]?.[0] as
      | { fetchOptions?: { onSuccess?: () => void } }
      | undefined;
    signOutOptions?.fetchOptions?.onSuccess?.();

    expect(push).toHaveBeenCalledWith("/login");
  });

  test("links signed-out users to login", () => {
    useSession.mockReturnValue({
      data: null,
      isPending: false,
      isRefetching: false,
      error: null,
      refetch: vi.fn(),
    });

    render(<UserMenu />);

    expect(screen.getByRole("link", { name: "Sign In" })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
