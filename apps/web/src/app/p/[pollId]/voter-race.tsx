"use client";

import type { Race } from "@tiebreak-app/api/race";
import { useEffect, useRef, useState } from "react";

import { MAIN_CONTENT } from "@/components/main-content";
import { useDocumentTitle } from "@/lib/use-document-title";
import { LeaderCard } from "@/race/leader-card";
import { PackList } from "@/race/pack-list";
import { formatVotes, joinNames, summarize } from "@/race/race-copy";
import { useLiveAnnouncement } from "@/race/use-live-announcement";

import { SuggestionEntry } from "./suggestion-entry";
import { formatClosingShort } from "./vote-helpers";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";

export function VoterRace({
  pollId,
  voterToken,
  poll,
  race,
  me,
  justCast,
  pendingLabel,
}: {
  pollId: string;
  voterToken: string;
  poll: {
    title: string;
    creatorName: string;
    closesAt: string | Date;
    suggestionsEnabled: boolean;
  };
  race: Race;
  me: {
    name: string;
    avatar: { seed: string; tint: string };
    choiceIds: string[];
  };
  justCast: boolean;
  pendingLabel: string | null;
}) {
  const receipt = useRef<HTMLElement>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [suggesterName, setSuggesterName] = useState(me.name);
  const announcement = useLiveAnnouncement(summarize(race));

  const rows =
    race.lead.kind === "single"
      ? [race.lead.option, ...race.pack]
      : race.lead.kind === "tied"
        ? [...race.lead.options, ...race.pack]
        : race.pack;
  const choice = joinNames(
    rows.filter((row) => me.choiceIds.includes(row.id)).map((row) => row.label),
  );

  useDocumentTitle(`You voted · ${poll.title} · Tiebreak`);

  useEffect(() => {
    if (justCast) receipt.current?.focus();
  }, [justCast]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyStatus("Link copied");
    } catch {
      setCopyStatus("Could not copy. Copy the address from your browser.");
    }
  }

  return (
    <div className="min-h-full bg-cream px-5 pb-8 text-cocoa">
      <div className="mx-auto w-full max-w-[375px]">
        <header className="flex items-center gap-2 pt-[18px]">
          <span
            aria-hidden="true"
            className="flex size-[22px] items-center justify-center rounded-full border-[2.5px] border-cocoa bg-tangerine text-[0.75rem] text-cream-bright"
          >
            ✓
          </span>
          <span className="font-display font-extrabold text-[1.1875rem] tracking-tight">
            tiebreak
          </span>
        </header>

        <main className="pt-3.5" {...MAIN_CONTENT}>
          <section
            ref={receipt}
            id="vote-receipt"
            tabIndex={-1}
            aria-label="Your vote"
            className={`flex items-center gap-3.5 rounded-[22px] border-[2.5px] border-cocoa bg-teal-soft px-[18px] py-4 ${focusRing}`}
          >
            <span
              aria-hidden="true"
              className="flex size-[34px] flex-none items-center justify-center rounded-full border-[2.5px] border-cocoa bg-teal text-cream"
            >
              <svg
                aria-hidden="true"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 13l5 5L20 6" />
              </svg>
            </span>
            <div>
              <p className="font-body font-extrabold text-[1.0625rem]">
                {justCast ? `Vote counted, ${me.name}` : `You backed ${choice}`}
              </p>
              <p className="mt-[3px] font-body font-medium text-sm">
                {justCast
                  ? `You picked ${choice}`
                  : "Votes are final. The race is still on."}
              </p>
            </div>
          </section>

          <h1 className="mt-[22px] text-pretty font-display font-extrabold text-[1.75rem] leading-[1.1] tracking-[-0.02em] [text-shadow:0.045em_0.045em_0_var(--color-butter)]">
            {poll.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2.5 font-body font-bold text-[0.8125rem] text-cocoa-soft">
            <p className="inline-flex items-center gap-[7px]">
              <span
                aria-hidden="true"
                className="inline-flex size-3 flex-none items-center justify-center rounded-full border-2 border-teal"
              >
                <span className="size-[5px] rounded-full bg-teal" />
              </span>
              Live ·{" "}
              <strong className="font-extrabold text-cocoa tabular-nums">
                {formatVotes(race.totalVoters)}
              </strong>{" "}
              in
            </p>
            <p>Closes {formatClosingShort(poll.closesAt)}</p>
          </div>

          <div className="mt-[18px]">
            <LeaderCard race={race} variant="voter" />
          </div>
          <PackList race={race} variant="voter" />

          <p className="mt-[18px] text-pretty font-body text-[0.9375rem] text-cocoa-soft leading-normal">
            Who backed what stays hidden until voting closes. Then the whole
            board opens up.
          </p>

          <button
            type="button"
            className={`mt-[18px] inline-flex min-h-[52px] w-full items-center justify-center gap-[9px] rounded-full border-[2.5px] border-cocoa bg-cocoa px-5 py-3.5 font-display font-extrabold text-[1rem] text-cream shadow-[inset_0_-3px_0_rgb(0_0_0/35%)] active:translate-y-[1.5px] active:shadow-none ${focusRing}`}
            onClick={() => void copyLink()}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="9" y="9" width="11" height="12" rx="2.5" />
              <path d="M15 5.5A2.5 2.5 0 0012.5 3h-6A3.5 3.5 0 003 6.5v8" />
            </svg>
            Copy link · nudge the stragglers
          </button>

          {poll.suggestionsEnabled ? (
            <SuggestionEntry
              pollId={pollId}
              voterToken={voterToken}
              creatorName={poll.creatorName}
              name={suggesterName}
              onNameChange={setSuggesterName}
              avatar={me.avatar}
              pendingLabel={pendingLabel}
              triggerClassName="min-h-12 w-full rounded-full border-[2.5px] border-cocoa bg-card px-5 font-body font-bold text-[0.9375rem] text-cocoa hover:bg-cream-deep active:translate-y-[1.5px]"
            />
          ) : null}

          <p
            role="status"
            className="mt-2.5 min-h-5 text-center font-body font-bold text-sm text-teal"
          >
            {copyStatus}
          </p>
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </main>
      </div>
    </div>
  );
}
