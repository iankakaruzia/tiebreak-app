"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@tiebreak-app/ui/components/button";
import { useEffect, useRef, useState } from "react";
import { authoredErrorMessage } from "@/utils/authored-error";
import { trpc } from "@/utils/trpc";

import { getAvatarUrl } from "../../p/[pollId]/vote-helpers";
import {
  PendingSuggestion,
  type PendingSuggestionData,
} from "./pending-suggestion";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";
const BALLOT_HEADING_ID = "ballot-heading";
const RECEIPT_ID = "decline-receipt";

export default function CreatorPoll({ pollId }: { pollId: string }) {
  const poll = useQuery(trpc.polls.getCreatorPoll.queryOptions({ pollId }));
  const moderate = useMutation(trpc.polls.moderateSuggestion.mutationOptions());
  const [status, setStatus] = useState("");
  const [declined, setDeclined] = useState<PendingSuggestionData | null>(null);
  // The id focus should land on once that element exists. A ruling removes the
  // focused card, so the target is chosen here instead of falling to <body>.
  const focusRequest = useRef<string | null>(null);

  useEffect(() => {
    if (!focusRequest.current) return;
    const target = document.getElementById(focusRequest.current);
    if (!target) return;
    target.focus();
    focusRequest.current = null;
  });

  if (poll.isPending) {
    return (
      <main
        aria-label="Loading poll"
        className="min-h-full bg-cream px-5 pt-10"
      >
        <div className="mx-auto h-10 max-w-content rounded-full bg-cream-deep" />
      </main>
    );
  }
  if (!poll.data) {
    return (
      <main className="min-h-full bg-cream px-5 pt-16 text-center text-cocoa">
        <h1 className="font-display font-extrabold text-3xl">
          This poll is missing.
        </h1>
        <p className="mt-3 font-body text-cocoa-soft">
          It may belong to another account.
        </p>
      </main>
    );
  }

  const data = poll.data;
  const busy = moderate.isPending || poll.isFetching;

  async function rule(
    suggestion: PendingSuggestionData,
    action: "approve" | "decline" | "restore",
  ) {
    // Emptied first so a repeated outcome changes the live region again.
    setStatus("");
    try {
      await moderate.mutateAsync({ pollId, optionId: suggestion.id, action });
    } catch (error) {
      const reason = authoredErrorMessage(error);
      await poll.refetch();
      if (reason && action === "restore") {
        focusRequest.current = BALLOT_HEADING_ID;
        setDeclined(null);
      }
      setStatus(reason ?? "That didn’t go through. Try again.");
      return;
    }

    if (action === "restore") {
      // The receipt holds focus until the restored bubble is on the page.
      await poll.refetch();
      focusRequest.current = `pending-${suggestion.id}`;
      setDeclined(null);
      setStatus("Suggestion restored. It is waiting on you again.");
      return;
    }

    if (action === "approve") {
      const next = data.pending.find((item) => item.id !== suggestion.id);
      focusRequest.current = next ? `pending-${next.id}` : BALLOT_HEADING_ID;
      setStatus(`${suggestion.label} added to the ballot with 0 votes`);
    } else {
      focusRequest.current = RECEIPT_ID;
      setDeclined(suggestion);
      setStatus("Suggestion declined — nothing changed on the ballot");
    }
    await poll.refetch();
  }

  return (
    <main className="min-h-full bg-cream px-5 pt-8 pb-16 text-cocoa sm:px-8">
      <div className="mx-auto w-full max-w-content">
        <p className="inline-flex min-h-7 items-center gap-2 rounded-full bg-teal-soft px-3.5 font-display font-extrabold text-teal-deep text-xs uppercase tracking-[0.06em]">
          <span aria-hidden="true" className="size-2 rounded-full bg-teal" />
          {data.status === "open" ? "Voting open" : "Settled"}
        </p>
        <h1 className="mt-4 font-display font-extrabold text-[clamp(2.25rem,5vw,3.25rem)] leading-tight tracking-[-0.02em] [text-shadow:0.04em_0.04em_0_var(--color-butter)]">
          {data.title}
        </h1>

        <section className="mt-8 rounded-[22px] border-[2.5px] border-cocoa bg-card p-6">
          <h2
            id={BALLOT_HEADING_ID}
            tabIndex={-1}
            className={`font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.08em] ${focusRing}`}
          >
            On the ballot
          </h2>
          <ul aria-labelledby={BALLOT_HEADING_ID} className="mt-4 grid gap-4">
            {data.options.map((option) => (
              <li
                key={option.id}
                className="flex flex-wrap items-center gap-x-6 gap-y-2"
              >
                <span className="min-w-0 flex-1 font-body font-extrabold text-[1.0625rem]">
                  {option.label}
                </span>
                {option.suggestedBy ? (
                  <span className="inline-flex items-center gap-2 rounded-full bg-cream-deep py-1 pr-3 pl-1 font-body font-bold text-cocoa text-sm">
                    <span
                      aria-hidden="true"
                      className="size-[22px] rounded-full border-2 border-cocoa bg-center bg-cover"
                      style={{
                        backgroundColor: `#${option.suggestedBy.avatar.tint}`,
                        backgroundImage: `url(${getAvatarUrl(option.suggestedBy.avatar.seed, option.suggestedBy.avatar.tint)})`,
                      }}
                    />
                    Suggested by {option.suggestedBy.name}
                  </span>
                ) : null}
                <span className="w-[118px] text-right font-body font-bold text-cocoa-soft tabular-nums">
                  {option.voteCount} {option.voteCount === 1 ? "vote" : "votes"}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {data.pending.map((suggestion) => (
          <PendingSuggestion
            key={suggestion.id}
            suggestion={suggestion}
            busy={busy}
            onApprove={() => void rule(suggestion, "approve")}
            onDecline={() => void rule(suggestion, "decline")}
          />
        ))}

        {declined ? (
          // biome-ignore lint/a11y/useSemanticElements: a focusable receipt, not a form fieldset
          <div
            id={RECEIPT_ID}
            role="group"
            aria-label="Declined suggestion"
            tabIndex={-1}
            className={`mt-[22px] flex flex-wrap items-center gap-4 rounded-[22px] border-[2.5px] border-cocoa-faint bg-cream-deep px-6 py-4 ${focusRing}`}
          >
            <p className="min-w-60 flex-1 font-body text-[0.9375rem]">
              {declined.suggestedBy.name}’s suggestion declined. Nothing changed
              on the ballot.
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              focusableWhenDisabled
              className={`min-h-11 border-[2.5px] px-[22px] font-body font-bold text-[0.9375rem] ${focusRing}`}
              onClick={() => void rule(declined, "restore")}
            >
              Undo
            </Button>
          </div>
        ) : null}

        <p
          role="status"
          className="mt-3 min-h-5 pl-7 font-body font-bold text-sm text-teal"
        >
          {status}
        </p>
      </div>
    </main>
  );
}
