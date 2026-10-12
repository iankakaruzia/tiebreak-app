import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { authClient } from "@/lib/auth-client";

import AuthScreen from "./auth-screen";

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    signIn: {
      social: vi.fn(),
    },
  },
}));

const socialSignIn = vi.mocked(authClient.signIn.social);

describe("AuthScreen", () => {
  afterEach(cleanup);

  beforeEach(() => {
    socialSignIn.mockReset();
    socialSignIn.mockResolvedValue({});
    window.history.replaceState({}, "", "/");
  });

  test("renders the Google-only sign-up screen", () => {
    render(<AuthScreen mode="signup" />);

    expect(
      screen.getByRole("heading", { name: "Sign up" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  test("is the skip target of the layout's skip link", () => {
    render(<AuthScreen mode="login" />);

    expect(
      screen.queryByRole("link", { name: "Skip to content" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1");
  });

  test("renders the Google-only log-in screen and reciprocal link", () => {
    render(<AuthScreen mode="login" />);

    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(
      within(screen.getByRole("main")).getByRole("link", { name: "Sign up" }),
    ).toHaveAttribute("href", "/signup");
    expect(screen.getByRole("link", { name: "Try as guest" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  test("starts Google sign-in with the dashboard callback", async () => {
    render(<AuthScreen mode="signup" />);

    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(socialSignIn).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/dashboard",
      errorCallbackURL: "/signup",
    });
  });

  test("shows a safe callback error and omits unavailable legal links", async () => {
    window.history.replaceState(
      {},
      "",
      "/signup?error=access_denied&error_description=untrusted-details",
    );
    render(<AuthScreen mode="signup" />);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Google sign-in was cancelled.",
    );
    expect(
      screen.queryByRole("link", { name: "Terms" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Privacy policy" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("untrusted-details")).not.toBeInTheDocument();
  });

  test("shows an accessible pending state while Google sign-in starts", async () => {
    let resolveSignIn: (value: object) => void = () => undefined;
    socialSignIn.mockReturnValue(
      new Promise((resolve) => {
        resolveSignIn = resolve;
      }),
    );
    render(<AuthScreen mode="login" />);

    const button = screen.getByRole("button", { name: "Continue with Google" });
    fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(screen.getByText("Connecting to Google…")).toBeInTheDocument();

    resolveSignIn({});
  });

  test("announces an OAuth initiation error accessibly", async () => {
    socialSignIn.mockResolvedValue({
      error: { message: "Google sign-in could not start" },
    });
    render(<AuthScreen mode="signup" />);

    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Google sign-in could not start",
      );
    });
  });
});
