import Link from "next/link";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";

export function MissingPoll() {
  return (
    <div className="min-h-full bg-cream text-cocoa">
      <nav className="flex h-[4.75rem] items-center px-8">
        <div className="mx-auto flex w-full max-w-page items-center">
          <Link
            className={`inline-flex min-h-11 items-center gap-2 rounded-full py-2 text-cocoa no-underline ${focusRing}`}
            href="/"
          >
            <span
              aria-hidden="true"
              className="flex size-[26px] items-center justify-center rounded-full bg-cocoa"
            >
              <svg
                aria-hidden="true"
                className="size-[13px]"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  d="m4 13 5 5L20 6"
                  stroke="var(--color-cream)"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="4.2"
                />
              </svg>
            </span>
            <span className="font-display font-extrabold text-2xl leading-none tracking-tight">
              tiebreak
            </span>
          </Link>
        </div>
      </nav>

      <main
        className="w-full px-8 pt-[72px] pb-24"
        id="main-content"
        tabIndex={-1}
      >
        <div className="mx-auto w-full max-w-[40rem]">
          <p className="font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.08em]">
            404
          </p>
          <h1 className="mt-3.5 max-w-full text-pretty font-display font-extrabold text-[clamp(2.5rem,10vw,3.25rem)] leading-tight tracking-tight">
            This poll isn’t here.
          </h1>
          <p className="mt-5 max-w-[30rem] text-pretty font-body text-[1.1875rem] text-cocoa-soft leading-body">
            It may have been deleted or the link is wrong. Worth checking the
            chat for a newer one — links get pasted twice.
          </p>

          <div className="mt-[34px] flex flex-wrap items-center gap-[18px]">
            <Link
              className={`inline-flex min-h-14 items-center rounded-full border-[2.5px] border-cocoa bg-card px-[30px] py-4 font-body font-bold text-cocoa hover:bg-cream-deep ${focusRing}`}
              href="/dashboard?guest=1"
            >
              Try as guest
            </Link>
            <Link
              className={`inline-flex min-h-11 items-center py-2 font-body font-bold text-cocoa hover:underline ${focusRing}`}
              href="/"
            >
              Back to Tiebreak
            </Link>
          </div>

          <p className="mt-11 border-cream-edge border-t-2 border-dashed pt-[26px] font-body text-[0.9375rem] text-cocoa-soft">
            Settled polls stay up for 30 days after they close, then they’re
            removed.
          </p>
        </div>
      </main>
    </div>
  );
}
