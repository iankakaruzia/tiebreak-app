"use client";

import type { SettledOption, SettledReveal } from "@tiebreak-app/api/race";
import { useEffect, useRef, useState } from "react";
import { getAvatarUrl } from "@/app/p/[pollId]/vote-helpers";
import { MAIN_CONTENT } from "@/components/main-content";
import { useDocumentTitle } from "@/lib/use-document-title";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";

export function SettledRevealView({
  reveal,
  isCreator,
  onReopen,
}: {
  reveal: SettledReveal;
  isCreator: boolean;
  onReopen?: () => void;
}) {
  const revealRef = useRef<HTMLDivElement>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [revealVisit, setRevealVisit] = useState<
    "pending" | "first" | "repeat"
  >("pending");
  const { result } = reveal;
  useDocumentTitle(`It’s settled · ${reveal.title} · Tiebreak`);
  const isTie = result.kind === "tie";
  const highlightedIds = new Set(
    result.kind === "winner"
      ? [result.option.id]
      : result.kind === "tie"
        ? result.options.map((option) => option.id)
        : [],
  );
  const remaining = reveal.options.filter(
    (option) => !highlightedIds.has(option.id),
  );

  useEffect(() => {
    const storageKey = `tiebreak:revealed:${reveal.shareUrl}`;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion && !window.sessionStorage.getItem(storageKey)) {
      window.sessionStorage.setItem(storageKey, "1");
      setRevealVisit("first");
      if (typeof revealRef.current?.animate === "function") {
        revealRef.current.animate(
          [
            { opacity: 0, transform: "translateY(8px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 500, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        );
      }
    } else {
      setRevealVisit("repeat");
    }
  }, [reveal.shareUrl]);

  async function copyResult() {
    try {
      await window.navigator.clipboard.writeText(reveal.copyResult);
      setCopyStatus("Result copied");
    } catch {
      setCopyStatus("Could not copy. Copy the result by hand.");
    }
  }

  async function copyLink() {
    try {
      await window.navigator.clipboard.writeText(reveal.copyLink);
      setCopyStatus("Link copied");
    } catch {
      setCopyStatus("Could not copy. Copy the link by hand.");
    }
  }

  return (
    <div
      ref={revealRef}
      className={`min-h-full bg-cream px-5 pb-8 text-cocoa ${
        revealVisit === "pending" ? "translate-y-2" : "translate-y-0"
      }`}
    >
      <div className="mx-auto w-full max-w-[375px]">
        <header className="flex items-center gap-2 pt-[18px]">
          <span
            aria-hidden="true"
            className={`flex size-[22px] items-center justify-center rounded-full border-[2.5px] border-cocoa text-[0.75rem] ${
              isTie ? "bg-cocoa text-cream" : "bg-tangerine text-cream-bright"
            }`}
          >
            ✓
          </span>
          <span className="font-display font-extrabold text-[1.1875rem] tracking-tight">
            tiebreak
          </span>
          <span className="ml-auto inline-flex items-center gap-[7px] rounded-full bg-cream-deep px-3.5 py-2 font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.06em]">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-cocoa-faint"
            />
            Voting closed
          </span>
        </header>

        <main className="pt-4" {...MAIN_CONTENT}>
          <p className="font-body font-bold text-[0.9375rem] text-cocoa-soft">
            {reveal.title}
          </p>
          <h1 className="mt-2 text-pretty font-display font-extrabold text-[2rem] leading-tight tracking-tight [text-shadow:0.045em_0.045em_0_var(--color-butter)]">
            {isTie
              ? `Tied at ${result.votesEach} votes each.`
              : result.kind === "winner"
                ? "It’s settled."
                : "Nobody voted."}
          </h1>
          {isTie ? (
            <p className="mt-3 text-pretty font-body text-base text-cocoa-soft leading-body">
              {result.options.map((option) => option.label).join(" and ")}{" "}
              finished level. Nobody wins this one — someone’s going to have to
              flip a coin or choose again.
            </p>
          ) : null}

          {result.kind === "winner" ? (
            <WinnerCard option={result.option} aheadBy={result.aheadBy} />
          ) : null}
          {result.kind === "tie" ? (
            <section aria-label="Tied options" className="mt-5 grid gap-3">
              {result.options.map((option) => (
                <TieCard key={option.id} option={option} />
              ))}
            </section>
          ) : null}

          {remaining.length ? (
            <section
              aria-label="Full results"
              className="mt-3.5 rounded-[22px] border-[2.5px] border-cocoa bg-card px-[18px] py-1"
            >
              <ul className="m-0 list-none p-0">
                {remaining.map((option, index) => (
                  <ResultRow
                    key={option.id}
                    option={option}
                    last={index === remaining.length - 1}
                  />
                ))}
              </ul>
            </section>
          ) : null}

          {reveal.viewer.isLatecomer ? (
            <p className="mt-4 font-body font-bold text-cocoa-soft">
              You didn’t vote this time.
            </p>
          ) : null}
          <p className="mt-4 text-pretty font-body text-[0.9375rem] text-cocoa-soft leading-normal">
            {reveal.totalVoters} {reveal.totalVoters === 1 ? "vote" : "votes"}{" "}
            in. Closed{" "}
            {new Intl.DateTimeFormat("en", {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(reveal.settledAt))}{" "}
            by {reveal.creatorName}.
          </p>

          <div className="mt-[18px] flex flex-col gap-2.5">
            <button
              type="button"
              className={`inline-flex min-h-[52px] w-full items-center justify-center gap-[9px] rounded-full border-[2.5px] border-cocoa px-5 py-3.5 font-display font-extrabold text-[1rem] text-cream shadow-press-cocoa active:translate-y-[1.5px] active:shadow-none ${
                isTie ? "bg-tangerine" : "bg-cocoa"
              } ${focusRing}`}
              onClick={() => void copyResult()}
            >
              Copy result
            </button>
            <button
              type="button"
              className={`min-h-12 w-full rounded-full border-[2.5px] border-cocoa bg-card px-5 py-3 font-body font-bold text-[0.9375rem] hover:bg-cream-deep active:translate-y-[1.5px] ${focusRing}`}
              onClick={() => void copyLink()}
            >
              Copy link
            </button>
            {isCreator ? (
              <button
                type="button"
                className={`min-h-12 w-full rounded-full border-[2.5px] border-cocoa bg-card px-5 py-3 font-body font-bold text-[0.9375rem] hover:bg-cream-deep active:translate-y-[1.5px] ${focusRing}`}
                onClick={onReopen}
              >
                Reopen voting
              </button>
            ) : null}
          </div>
          <p
            role="status"
            className="mt-2.5 min-h-5 text-center font-body font-bold text-sm text-teal"
          >
            {copyStatus}
          </p>
        </main>
      </div>
    </div>
  );
}

function WinnerCard({
  option,
  aheadBy,
}: {
  option: SettledOption;
  aheadBy: number;
}) {
  return (
    <section
      aria-label="Winning option"
      className="mt-[18px] overflow-hidden rounded-[22px] border-[2.5px] border-cocoa bg-tangerine p-5 text-cream-bright"
    >
      <p className="inline-flex items-center gap-[7px] rounded-full border-2 border-cocoa bg-butter px-3.5 py-1 font-display font-extrabold text-cocoa text-xs uppercase tracking-[0.06em]">
        ✓ Winner
      </p>
      <h2 className="mt-3 font-display font-extrabold text-[1.875rem] leading-tight">
        {option.label}
      </h2>
      <SuggestedBy option={option} />
      <p className="mt-3 inline-flex rounded-full bg-cocoa/35 px-3.5 py-1.5 font-body font-bold text-[0.8125rem] tabular-nums">
        {option.votes} votes · won by {aheadBy}
      </p>
      <Attribution voters={option.voters} dark />
    </section>
  );
}

function TieCard({ option }: { option: SettledOption }) {
  return (
    <article className="rounded-[22px] border-[2.5px] border-cocoa bg-butter p-[18px]">
      <p className="inline-flex rounded-full border-2 border-cocoa bg-card px-3.5 py-1 font-display font-extrabold text-xs uppercase tracking-[0.06em]">
        Tied
      </p>
      <h2 className="mt-3 font-display font-extrabold text-2xl leading-tight">
        {option.label}
      </h2>
      <SuggestedBy option={option} />
      <p className="mt-2.5 font-body font-extrabold tabular-nums">
        {option.votes} votes · {option.percent}%
      </p>
      <Attribution voters={option.voters} />
    </article>
  );
}

function ResultRow({ option, last }: { option: SettledOption; last: boolean }) {
  return (
    <li
      className={`py-[18px] ${last ? "" : "border-cream-deep border-b-2 border-dashed"}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-pretty font-body font-extrabold leading-tight">
          {option.label}
        </p>
        <p className="flex-none font-body font-bold text-[0.8125rem] text-cocoa-soft tabular-nums">
          {option.votes} {option.votes === 1 ? "vote" : "votes"}
        </p>
      </div>
      <SuggestedBy option={option} />
      <div
        aria-hidden="true"
        className="mt-2.5 h-[11px] overflow-hidden rounded-full bg-cream-deep"
      >
        <div
          className="h-full rounded-full bg-teal"
          style={{ width: `${option.percent}%` }}
        />
      </div>
      {option.voters.length ? <Attribution voters={option.voters} /> : null}
      {option.emptyLabel ? (
        <p className="mt-2.5 font-body text-[0.8125rem] text-cocoa-soft">
          {option.emptyLabel}
        </p>
      ) : null}
    </li>
  );
}

function SuggestedBy({ option }: { option: SettledOption }) {
  return option.suggestedBy ? (
    <p className="mt-2 font-body font-bold text-[0.8125rem] text-cocoa-soft">
      Suggested by {option.suggestedBy.name}
    </p>
  ) : null;
}

function Attribution({
  voters,
  dark = false,
}: {
  voters: SettledOption["voters"];
  dark?: boolean;
}) {
  return (
    <div className="mt-4 border-current/35 border-t-2 border-dashed pt-4">
      <p
        className={`mb-2.5 font-display font-extrabold text-xs uppercase tracking-[0.06em] ${
          dark
            ? "inline-flex rounded-full bg-cocoa/35 px-3 py-1 text-cream-bright"
            : ""
        }`}
      >
        Backed by
      </p>
      <ul className="flex flex-wrap gap-[7px]">
        {voters.map((voter, index) => (
          <li
            key={`${voter.name}-${voter.avatar.seed}-${index}`}
            className={`inline-flex items-center gap-[7px] rounded-full px-1 py-1 pr-3.5 font-body font-bold text-[0.8125rem] ${
              dark
                ? "bg-cocoa/35 text-cream-bright"
                : "border-[1.5px] border-cocoa-faint bg-cream"
            }`}
          >
            <span
              aria-hidden="true"
              className="size-[22px] rounded-full border-2 border-cocoa bg-center bg-cover"
              style={{
                backgroundColor: `#${voter.avatar.tint}`,
                backgroundImage: `url(${getAvatarUrl(voter.avatar.seed, voter.avatar.tint)})`,
              }}
            />
            {voter.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
