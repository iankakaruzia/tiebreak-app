import { Wordmark } from "@tiebreak-app/ui/components/wordmark";
import Link from "next/link";

const beats = [
  {
    number: "1",
    title: "Share one link",
    body: "Make a poll in a minute and paste the link in the chat. Voters need no account.",
  },
  {
    number: "2",
    title: "Vote with a face",
    body: "Pick a name, a face and an option. One vote each, and it’s final.",
  },
  {
    number: "3",
    title: "Get a reveal",
    body: "Everyone watches the same live race. Who backed what opens up when you close it.",
  },
];

const packBars = [60, 40, 20];

export default function Home() {
  return (
    <div className="min-h-svh w-full min-w-0 overflow-x-clip bg-cream text-cocoa">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-5 focus:left-5 focus:z-10 focus:rounded-full focus:bg-card focus:px-4 focus:py-3 focus:font-body focus:font-bold focus:text-cocoa"
        href="#main-content"
      >
        Skip to main content
      </a>

      <nav
        className="flex min-h-[4.75rem] items-center px-5 sm:px-8"
        aria-label="Primary"
      >
        <div className="mx-auto flex w-full max-w-page items-center">
          <Wordmark className="text-2xl" />
          <div className="ml-auto flex items-center gap-5 font-body font-bold text-base">
            <Link
              className="inline-flex min-h-11 items-center rounded-full px-1 py-2"
              href="/login"
            >
              Log in
            </Link>
            <Link
              className="inline-flex min-h-11 items-center rounded-full border-[2.5px] border-cocoa bg-card px-5 py-2.5 text-cocoa no-underline transition-colors hover:bg-cream-deep"
              href="/signup"
            >
              Sign up
            </Link>
          </div>
        </div>
      </nav>

      <main id="main-content">
        <section className="mx-auto grid w-full max-w-page items-center gap-12 px-5 pt-10 pb-16 sm:gap-16 sm:px-8 sm:pt-[3.75rem] sm:pb-[4.5rem] lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
          <div>
            <h1 className="max-w-3xl text-pretty font-display font-extrabold text-[clamp(2.8rem,7vw,4.25rem)] leading-none tracking-[-0.03em] [text-shadow:0.035em_0.035em_0_var(--color-butter)]">
              Stop the group chat going in circles
            </h1>
            <p className="mt-6 max-w-[32rem] text-pretty font-body text-cocoa-soft text-xl leading-[1.55]">
              Tiebreak turns “whatever works” into a decision: one link, one
              vote each, and a live race everybody can see.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                className="inline-flex min-h-14 items-center gap-2 rounded-full border-[2.5px] border-cocoa bg-tangerine-deep px-8 py-4 font-display font-extrabold text-[1.0625rem] text-cream-bright no-underline shadow-[inset_0_-3px_0_rgb(56_38_26_/_40%)] transition-colors hover:bg-tangerine-hover active:translate-y-[1.5px] active:shadow-none"
                href="/dashboard?guest=1"
              >
                Try as guest
                <svg
                  aria-hidden="true"
                  fill="none"
                  height="18"
                  viewBox="0 0 24 24"
                  width="18"
                >
                  <path
                    d="M4 12h15M13 6l6 6-6 6"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.8"
                  />
                </svg>
              </Link>
              <Link
                className="inline-flex min-h-14 items-center rounded-full border-[2.5px] border-cocoa bg-card px-7 py-4 font-body font-bold text-base text-cocoa no-underline transition-colors hover:bg-cream-deep active:translate-y-[1.5px]"
                href="/signup"
              >
                Sign up
              </Link>
            </div>
            <p className="mt-4 font-body font-medium text-[0.9375rem] text-cocoa-soft">
              Guest mode opens a real sample poll. No account, nothing to
              install.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="relative flex min-h-[27rem] items-center justify-center"
          >
            <div className="absolute h-60 w-80 -translate-x-6 -translate-y-12 rotate-[-6deg] rounded-[22px] border-[2.5px] border-cream-edge bg-[#fdf7ea]" />
            <div className="relative w-full max-w-[23rem] rotate-[1.5deg] rounded-[22px] border-[2.5px] border-cocoa bg-card p-5">
              <p className="inline-flex items-center gap-2 rounded-full bg-teal-soft px-3.5 py-1.5 font-display font-extrabold text-xs uppercase tracking-[0.06em]">
                <span className="size-2 rounded-full bg-teal" />
                Voting open
              </p>
              <p className="mt-3.5 font-display font-extrabold text-[1.375rem] leading-[1.18]">
                Pizza night: what are we ordering?
              </p>
              <div className="mt-4 rounded-2xl border-[2.5px] border-cocoa bg-cream-deep p-4">
                <p className="font-body font-extrabold text-base">
                  Detroit-style from Emmy’s
                </p>
                <div className="mt-2.5 flex items-center gap-3">
                  <span className="font-black font-display text-2xl tabular-nums leading-none">
                    45%
                  </span>
                  <span className="font-body font-bold text-cocoa-soft text-xs tabular-nums">
                    5 of 11
                  </span>
                </div>
                <div className="mt-3 flex gap-1">
                  {Array.from({ length: 11 }, (_, index) => (
                    <span
                      className={`h-2.5 min-w-0 flex-1 rounded-[3px] ${index < 5 ? "bg-butter" : "bg-cream-edge"}`}
                      key={index}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-3.5 grid gap-3">
                {packBars.map((width) => (
                  <div className="flex items-center gap-3" key={width}>
                    <span className="block h-2.5 flex-1 overflow-hidden rounded-full bg-cream-deep">
                      <span
                        className="block h-full rounded-full bg-teal"
                        style={{ width: `${width}%` }}
                      />
                    </span>
                    <span className="w-11 text-right font-body font-bold text-cocoa-soft text-xs tabular-nums">
                      {Math.round((width / 60) * 27)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="How it works"
          className="mx-auto w-full max-w-page px-5 pb-20 sm:px-8 sm:pb-[5.5rem]"
        >
          <ol className="grid list-none gap-7 border-cream-edge border-t-2 border-dashed pt-10 lg:grid-cols-3">
            {beats.map((beat) => (
              <li
                className="rounded-[22px] border-[2.5px] border-cocoa bg-card p-6"
                key={beat.number}
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 items-center justify-center rounded-full border-[2.5px] border-cocoa bg-cream font-display font-extrabold text-[0.9375rem]"
                >
                  {beat.number}
                </span>
                <h2 className="mt-4 text-pretty font-display font-extrabold text-[1.375rem] leading-tight">
                  {beat.title}
                </h2>
                <p className="mt-2.5 text-pretty font-body text-base text-cocoa-soft leading-body">
                  {beat.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-label="Guest mode"
          className="mx-auto w-full max-w-page px-5 pb-20 sm:px-8 sm:pb-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-8 rounded-[22px] border-[2.5px] border-cocoa bg-cream-deep px-6 py-8 sm:px-9">
            <div className="min-w-0 sm:min-w-[18rem]">
              <h2 className="text-pretty font-display font-extrabold text-[1.875rem] leading-tight tracking-[-0.015em]">
                Have a look around first
              </h2>
              <p className="mt-2.5 max-w-[34rem] text-pretty font-body text-[1.0625rem] text-cocoa-soft leading-body">
                Guest mode drops you into Morgan&apos;s crew mid-argument about
                pizza, with open and settled polls to explore.
              </p>
            </div>
            <Link
              className="inline-flex min-h-[52px] shrink-0 items-center rounded-full border-[2.5px] border-cocoa bg-cocoa px-7.5 py-4 font-body font-bold text-base text-cream no-underline active:translate-y-[1.5px]"
              href="/dashboard?guest=1"
            >
              Try as guest
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-cream-edge border-t-2 border-dashed">
        <div className="mx-auto flex w-full max-w-page flex-wrap items-center justify-between gap-6 px-5 py-7 pb-10 sm:px-8">
          <p className="font-body font-bold text-[0.9375rem] text-cocoa-soft">
            Tiebreak — settle it with the crew
          </p>
          <nav
            aria-label="Footer"
            className="flex items-center gap-5 font-body text-[0.9375rem] text-cocoa-soft"
          >
            <a
              className="inline-flex min-h-11 items-center rounded-full py-2"
              href="#main-content"
            >
              Privacy
            </a>
            <a
              className="inline-flex min-h-11 items-center rounded-full py-2"
              href="#main-content"
            >
              Terms
            </a>
            <a
              className="inline-flex min-h-11 items-center rounded-full py-2"
              href="#main-content"
            >
              Contact
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
