"use client";

import { useEffect, useState } from "react";

import { authClient } from "@/lib/auth-client";

import { MAIN_CONTENT } from "./main-content";

type AuthMode = "login" | "signup";

const copy = {
  login: {
    heading: "Log in",
    intro: "Pick up where you left off — your open polls are still counting.",
    scope:
      "Use the same Google account you signed up with. There’s no password to forget.",
    switchPrompt: "New here?",
    switchLabel: "Sign up",
    switchHref: "/signup",
  },
  signup: {
    heading: "Sign up",
    intro:
      "An account is for making polls. The crew you send the link to never needs one.",
    scope:
      "We use your Google account for sign-in only — your name and email. Tiebreak never posts anywhere or reads your contacts.",
    switchPrompt: "Already have an account?",
    switchLabel: "Log in",
    switchHref: "/login",
  },
} satisfies Record<AuthMode, Record<string, string>>;

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      className="size-7 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#4285F4"
        d="M21.35 12.27c0-.71-.06-1.4-.18-2.06H12v3.9h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.23Z"
      />
      <path
        fill="#34A853"
        d="M12 21.75c2.63 0 4.84-.87 6.45-2.35l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.7-1.72-5.47-4.03H3.29v2.53A9.74 9.74 0 0 0 12 21.75Z"
      />
      <path
        fill="#FBBC05"
        d="M6.53 13.84a5.86 5.86 0 0 1 0-3.68V7.63H3.29a9.75 9.75 0 0 0 0 8.74l3.24-2.53Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.13c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.83 3.24 14.63 2.25 12 2.25a9.74 9.74 0 0 0-8.71 5.38l3.24 2.53C7.3 7.85 9.46 6.13 12 6.13Z"
      />
    </svg>
  );
}

const callbackErrors: Record<string, string> = {
  access_denied: "Google sign-in was cancelled.",
  internal_server_error: "Google sign-in could not be completed.",
  state_invalid: "Google sign-in expired. Try again.",
  state_mismatch: "Google sign-in expired. Try again.",
  state_not_found: "Google sign-in expired. Try again.",
};

function getCallbackError() {
  const errorCode = new URLSearchParams(window.location.search).get("error");
  return errorCode
    ? (callbackErrors[errorCode] ?? "Google sign-in could not be completed.")
    : null;
}

export default function AuthScreen({ mode }: { mode: AuthMode }) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const screenCopy = copy[mode];

  useEffect(() => {
    const callbackError = getCallbackError();
    if (callbackError) {
      setError(callbackError);
    }
  }, []);

  async function continueWithGoogle() {
    setError(null);
    setIsPending(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: mode === "signup" ? "/signup" : "/login",
      });

      if (result.error) {
        setError(result.error.message || "Google sign-in could not start.");
      }
    } catch {
      setError("Google sign-in could not start.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="min-h-svh bg-cream">
      <nav className="flex h-19 items-center px-8" aria-label="Auth navigation">
        <div className="mx-auto flex w-full max-w-page items-center">
          <a className="flex items-center gap-2 text-cocoa" href="/">
            <span
              aria-hidden="true"
              className="flex size-6.5 items-center justify-center rounded-full bg-cocoa"
            >
              <svg
                aria-hidden="true"
                className="size-3.25"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--color-cream)"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m4 13 5 5L20 6" />
              </svg>
            </span>
            <span className="font-display font-extrabold text-2xl tracking-tight">
              tiebreak
            </span>
          </a>
          <a
            className="ml-auto font-bold font-display text-cocoa text-sm"
            href={screenCopy.switchHref}
          >
            {screenCopy.switchLabel}
          </a>
        </div>
      </nav>

      <main
        className="mx-auto w-full max-w-[30rem] px-8 pt-14 pb-22"
        {...MAIN_CONTENT}
      >
        <h1 className="headline-offset font-display font-extrabold text-[2.75rem] leading-[1.05] tracking-tight">
          {screenCopy.heading}
        </h1>
        <p className="mt-4 font-body text-cocoa-soft text-md leading-body">
          {screenCopy.intro}
        </p>

        <section className="mt-7 rounded-lg border-[2.5px] border-cocoa bg-card p-6">
          <button
            type="button"
            className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full border-[2.5px] border-cocoa bg-tangerine-deep px-6 py-3.75 font-display font-extrabold text-cream-bright text-md shadow-press-tangerine transition-colors hover:bg-tangerine-hover disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Continue with Google"
            aria-busy={isPending}
            disabled={isPending}
            onClick={continueWithGoogle}
          >
            <GoogleMark />
            {isPending ? "Connecting to Google…" : "Continue with Google"}
          </button>
          <p className="mt-4 font-body text-base text-cocoa-soft leading-body">
            {screenCopy.scope}
          </p>
          {error ? (
            <p
              className="mt-4 font-body text-base text-cocoa leading-body"
              role="status"
              aria-live="polite"
            >
              {error}
            </p>
          ) : null}
        </section>

        <p className="mt-5 font-body font-medium text-base text-cocoa-soft">
          {screenCopy.switchPrompt}{" "}
          <a
            className="font-bold text-tangerine-deep"
            href={screenCopy.switchHref}
          >
            {screenCopy.switchLabel}
          </a>
        </p>

        <div className="mt-9 border-cream-edge border-t-2 border-dashed pt-6">
          <p className="font-body font-medium text-base text-cocoa-soft leading-body">
            {mode === "login"
              ? "Only here to vote? You don’t need to log in — open the link the group chat sent you."
              : "Only here to vote? You don’t need this page — open the link the group chat sent you."}
          </p>
          <a
            className="mt-3.5 inline-flex min-h-12 items-center rounded-full border-[2.5px] border-cocoa bg-card px-6 py-3 font-bold font-display text-cocoa text-sm hover:bg-cream-deep"
            href="/"
          >
            Try as guest
          </a>
        </div>
      </main>
    </div>
  );
}
