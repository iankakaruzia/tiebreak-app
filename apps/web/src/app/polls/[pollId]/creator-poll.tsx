"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@tiebreak-app/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@tiebreak-app/ui/components/dialog";
import { useEffect, useRef, useState } from "react";
import { MAIN_CONTENT } from "@/components/main-content";
import { DocumentTitle } from "@/lib/use-document-title";
import { LeaderCard } from "@/race/leader-card";
import { PackList } from "@/race/pack-list";
import { raceLine, summarize } from "@/race/race-copy";
import { SettledRevealView } from "@/race/settled-reveal";
import { useLiveAnnouncement } from "@/race/use-live-announcement";
import { authoredErrorMessage } from "@/utils/authored-error";
import { formatClosesLabel } from "@/utils/format-closing";
import { trpc } from "@/utils/trpc";

import { getAvatarUrl } from "../../p/[pollId]/vote-helpers";
import {
  PendingSuggestion,
  type PendingSuggestionData,
} from "./pending-suggestion";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";
const RACE_POLL_MS = 5000;
const BALLOT_HEADING_ID = "ballot-heading";
const RECEIPT_ID = "decline-receipt";

export default function CreatorPoll({ pollId }: { pollId: string }) {
  const poll = useQuery(
    trpc.polls.getCreatorPoll.queryOptions(
      { pollId },
      {
        refetchInterval: (query) =>
          query.state.data?.status === "open" ? RACE_POLL_MS : false,
      },
    ),
  );
  const moderate = useMutation(trpc.polls.moderateSuggestion.mutationOptions());
  const endVoting = useMutation(trpc.polls.endVoting.mutationOptions());
  const reopenVoting = useMutation(trpc.polls.reopenVoting.mutationOptions());
  const [status, setStatus] = useState("");
  const [declined, setDeclined] = useState<PendingSuggestionData | null>(null);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenAt, setReopenAt] = useState(() => defaultReopenAt());
  const [reopenError, setReopenError] = useState("");
  // Tracks a ruling in flight. Not poll.isFetching: the race polls every few
  // seconds, and that must not disable the moderation buttons mid-click.
  const [busy, setBusy] = useState(false);
  const announcement = useLiveAnnouncement(
    poll.data ? summarize(poll.data.race) : "",
  );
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
        {...MAIN_CONTENT}
      >
        <div className="mx-auto h-10 max-w-content rounded-full bg-cream-deep" />
      </main>
    );
  }
  if (!poll.data || poll.error?.data?.code === "NOT_FOUND") {
    return (
      <main
        className="min-h-full bg-cream px-5 pt-16 text-center text-cocoa"
        {...MAIN_CONTENT}
      >
        <DocumentTitle title="Poll not found · Tiebreak" />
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
  const open = data.status === "open";
  if (!open && data.reveal) {
    return (
      <>
        <SettledRevealView
          reveal={data.reveal}
          isCreator
          onReopen={() => {
            setReopenAt(defaultReopenAt());
            setReopenError("");
            setReopenOpen(true);
          }}
        />
        <Dialog
          open={reopenOpen}
          onOpenChange={(open) => {
            setReopenOpen(open);
            if (open) setReopenError("");
          }}
        >
          <DialogContent
            role="dialog"
            aria-modal="true"
            showCloseButton={false}
            className="fixed inset-x-0 top-auto bottom-0 mx-auto w-[calc(100%-2.5rem)] max-w-[335px] translate-x-0 translate-y-0 gap-0 rounded-[26px] border-[2.5px] border-cocoa bg-card p-[26px_22px_22px] text-cocoa sm:bottom-5"
          >
            <DialogTitle className="font-display font-extrabold text-[1.625rem] leading-tight tracking-tight">
              Reopen voting?
            </DialogTitle>
            <DialogDescription className="mt-3 font-body text-base text-cocoa-soft leading-body">
              This brings the poll back for another round. Choose a new closing
              time for the crew.
            </DialogDescription>
            <label
              htmlFor="reopen-closes-at"
              className="mt-5 font-body font-extrabold text-[0.9375rem]"
            >
              New closing time
            </label>
            <input
              id="reopen-closes-at"
              type="datetime-local"
              value={reopenAt}
              min={formatDateTimeLocal(new Date())}
              aria-describedby="reopen-error"
              onChange={(event) => {
                setReopenAt(event.target.value);
                setReopenError("");
              }}
              className={`mt-2 min-h-12 rounded-full border-[2.5px] border-cocoa bg-cream px-4 font-body ${focusRing}`}
            />
            <p
              id="reopen-error"
              role="alert"
              className="mt-2 min-h-5 font-body font-bold text-sm text-tangerine-deep"
            >
              {reopenError}
            </p>
            <div className="mt-5 grid gap-2.5">
              <Button
                type="button"
                className={`min-h-[52px] bg-teal text-cream shadow-press-teal ${focusRing}`}
                disabled={reopenVoting.isPending}
                onClick={async () => {
                  const nextClosing = new Date(reopenAt);
                  if (nextClosing <= new Date()) {
                    setReopenError("Choose a future closing time.");
                    return;
                  }
                  try {
                    await reopenVoting.mutateAsync({
                      pollId,
                      closesAt: nextClosing.toISOString(),
                    });
                    setReopenOpen(false);
                    setStatus("");
                    await poll.refetch();
                  } catch {
                    setReopenError("Could not reopen voting. Try again.");
                  }
                }}
              >
                Reopen voting
              </Button>
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className={`min-h-12 ${focusRing}`}
                  />
                }
              >
                Keep it closed
              </DialogClose>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }
  const score = raceLine(data.race);
  const shareUrl = `${window.location.origin}/p/${pollId}`;

  async function copyLink() {
    setStatus("");
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("Link copied");
    } catch {
      setStatus("Could not copy. Select the link and copy it by hand.");
    }
  }

  async function rule(
    suggestion: PendingSuggestionData,
    action: "approve" | "decline" | "restore",
  ) {
    setBusy(true);
    try {
      await applyRuling(suggestion, action);
    } finally {
      setBusy(false);
    }
  }

  async function applyRuling(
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
    <main
      className="min-h-full bg-cream px-5 pt-7 pb-20 text-cocoa sm:px-8"
      {...MAIN_CONTENT}
    >
      <DocumentTitle title={`${data.title} · Tiebreak`} />
      <div className="mx-auto w-full max-w-content">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="inline-flex items-center gap-2 rounded-full bg-teal-soft px-4 py-2 font-display font-extrabold text-[0.8125rem] text-cocoa uppercase tracking-[0.06em]">
            <span aria-hidden="true" className="size-2 rounded-full bg-teal" />
            {open ? "Voting open" : "Settled"}
          </p>
          {open ? (
            <p className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-cocoa-faint bg-card px-4 py-2 font-body font-bold text-[0.8125rem] tabular-nums">
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                className="text-cocoa-soft"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7.5V12l3.5 2" />
              </svg>
              {formatClosesLabel(data.closesAt)}
            </p>
          ) : null}
        </div>
        <h1 className="mt-[18px] text-pretty font-display font-extrabold text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.06] tracking-[-0.02em] [text-shadow:0.045em_0.045em_0_var(--color-butter)]">
          {data.title}
        </h1>

        <Crew crew={data.crew} />

        <h2
          id={BALLOT_HEADING_ID}
          tabIndex={-1}
          className={`sr-only focus:not-sr-only focus:mt-5 focus:block focus:w-fit focus:font-display focus:font-extrabold focus:text-cocoa-soft focus:text-xs focus:uppercase focus:tracking-[0.08em] ${focusRing}`}
        >
          The race
        </h2>
        <div className="mt-[30px]">
          <LeaderCard race={data.race} variant="creator" />
        </div>
        <PackList race={data.race} variant="creator" />

        <div className="mt-[22px] flex flex-wrap items-center justify-between gap-4">
          <p className="font-body font-extrabold text-[1.0625rem] tabular-nums">
            {score ? (
              <>
                {score.count} —{" "}
                <span className="text-tangerine-deep">{score.mood}</span>
              </>
            ) : (
              "No votes yet"
            )}
          </p>
          {open ? (
            <p className="inline-flex items-center gap-[9px] font-body font-medium text-[0.9375rem] text-cocoa-soft">
              <span
                aria-hidden="true"
                className="inline-flex size-3.5 items-center justify-center rounded-full border-2 border-teal"
              >
                <span className="size-1.5 rounded-full bg-teal" />
              </span>
              Live — updates as votes land
            </p>
          ) : null}
        </div>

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

        <section
          aria-label="Share"
          className="mt-[30px] flex flex-col gap-3 rounded-[28px] bg-cream-deep p-4 sm:flex-row sm:items-center sm:gap-[18px] sm:rounded-full sm:py-3.5 sm:pr-4 sm:pl-7"
        >
          <p className="min-w-0 font-body text-[0.9375rem] text-cocoa-soft sm:flex-1 sm:truncate">
            Anyone with the link can vote:{" "}
            <strong className="break-all font-extrabold text-cocoa">
              {shareUrl.replace(/^https?:\/\//, "")}
            </strong>
          </p>
          <button
            type="button"
            className={`inline-flex min-h-11 flex-none items-center justify-center gap-[9px] rounded-full border-[2.5px] border-cocoa bg-cocoa px-6 py-3 font-body font-bold text-[0.9375rem] text-cream shadow-press-cocoa active:translate-y-[1.5px] active:shadow-none ${focusRing}`}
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
            Copy link
          </button>
          {open ? (
            <button
              type="button"
              className={`inline-flex min-h-11 flex-none items-center justify-center rounded-full border-[2.5px] border-cocoa bg-card px-6 py-3 font-body font-bold text-[0.9375rem] hover:bg-cream-deep active:translate-y-[1.5px] ${focusRing}`}
              disabled={endVoting.isPending}
              onClick={async () => {
                setStatus("");
                try {
                  await endVoting.mutateAsync({ pollId });
                  await poll.refetch();
                  setStatus("Voting ended");
                } catch {
                  setStatus("Could not end voting. Try again.");
                }
              }}
            >
              End voting
            </button>
          ) : null}
        </section>

        <p
          role="status"
          className="mt-3 min-h-5 pl-7 font-body font-bold text-sm text-teal"
        >
          {status}
        </p>
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </div>
    </main>
  );
}

function formatDateTimeLocal(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function defaultReopenAt() {
  return formatDateTimeLocal(new Date(Date.now() + 24 * 60 * 60 * 1000));
}

const UNITS = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
] as const;

function timeAgo(iso: string) {
  const elapsed = Date.now() - new Date(iso).getTime();
  const unit = UNITS.find(([, size]) => elapsed >= size);
  if (!unit) return "just now";
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
    -Math.floor(elapsed / unit[1]),
    unit[0],
  );
}

function Crew({
  crew,
}: {
  crew: {
    count: number;
    recent: Array<{ seed: string; tint: string }>;
    lastCastAt: string | null;
  };
}) {
  if (!crew.lastCastAt) {
    return (
      <p className="mt-4 font-body text-[0.9375rem] text-cocoa-soft">
        Nobody has voted yet.
      </p>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <div aria-hidden="true" className="flex items-center pl-2.5">
        {crew.recent.map((face, index) => (
          <span
            key={index}
            className="-ml-2.5 block size-[34px] rounded-full border-[2.5px] border-cocoa bg-center bg-cover"
            style={{
              backgroundColor: `#${face.tint}`,
              backgroundImage: `url(${getAvatarUrl(face.seed, face.tint)})`,
            }}
          />
        ))}
      </div>
      <p className="font-body text-[0.9375rem] text-cocoa-soft">
        <strong className="font-extrabold text-cocoa tabular-nums">
          {crew.count} of your crew
        </strong>{" "}
        voted · last one {timeAgo(crew.lastCastAt)}
      </p>
    </div>
  );
}
