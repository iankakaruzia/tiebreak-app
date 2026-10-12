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
import { Input } from "@tiebreak-app/ui/components/input";
import { Label } from "@tiebreak-app/ui/components/label";
import { useEffect, useRef, useState } from "react";
import { MAIN_CONTENT } from "@/components/main-content";
import { DocumentTitle } from "@/lib/use-document-title";
import { SettledRevealView } from "@/race/settled-reveal";
import { trpc } from "@/utils/trpc";
import { MissingPoll } from "./missing-poll";
import { SuggestionEntry } from "./suggestion-entry";
import {
  formatClosingShort,
  getAvatarUrl,
  getVoterToken,
  TINTS,
  type Tint,
} from "./vote-helpers";
import { VoterRace } from "./voter-race";

const FACE_SEEDS = ["Priya", "Ada", "Kai", "Noor", "Theo", "Lena"] as const;
const TINT_LABELS: Record<Tint, string> = {
  f8c9b9: "Peach",
  cbe2d8: "Teal",
  f6e0a4: "Butter",
  e3d2f2: "Lilac",
};
const RACE_POLL_MS = 5000;
const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";

type FormState = {
  name: string;
  face: string;
  tint: Tint | null;
  optionId: string;
  attempted: boolean;
  confirmOpen: boolean;
};

export default function VotePage({ pollId }: { pollId: string }) {
  const [voterToken, setVoterToken] = useState(() =>
    typeof window === "undefined" ? "" : getVoterToken(pollId),
  );
  const [state, setState] = useState<FormState>({
    name: "",
    face: "",
    tint: null,
    optionId: "",
    attempted: false,
    confirmOpen: false,
  });
  const [castSuccess, setCastSuccess] = useState(false);
  const [castError, setCastError] = useState(false);
  const castButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const goBackButtonRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!voterToken) setVoterToken(getVoterToken(pollId));
  }, [pollId, voterToken]);

  useEffect(() => {
    if (!state.confirmOpen) return;

    function trapDialogTab(event: KeyboardEvent) {
      if (event.key !== "Tab") return;
      if (
        event.shiftKey &&
        document.activeElement === confirmButtonRef.current
      ) {
        event.preventDefault();
        goBackButtonRef.current?.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === goBackButtonRef.current
      ) {
        event.preventDefault();
        confirmButtonRef.current?.focus();
      }
    }

    document.addEventListener("keydown", trapDialogTab, true);
    requestAnimationFrame(() => confirmButtonRef.current?.focus());
    return () => document.removeEventListener("keydown", trapDialogTab, true);
  }, [state.confirmOpen]);

  const votePage = useQuery(
    trpc.polls.getVotePage.queryOptions(
      { pollId, voterToken },
      {
        enabled: Boolean(voterToken),
        // The race only exists once this voter has voted, so the ballot never
        // polls. After a cast it polls even without a race, so a failed
        // refresh recovers on its own.
        refetchInterval: (query) =>
          query.state.data?.poll.status === "open" &&
          (castSuccess || query.state.data.race)
            ? RACE_POLL_MS
            : false,
      },
    ),
  );
  const castVote = useMutation(trpc.polls.castVote.mutationOptions());
  const poll = votePage.data?.poll;
  const selectedOption = poll?.options.find(
    (option) => option.id === state.optionId,
  );
  const activeTint: Tint = state.tint ?? "cbe2d8";
  const hasName = state.name.trim().length > 0;
  const ready = hasName && Boolean(selectedOption);

  function updateState(update: Partial<FormState>) {
    setState((current) => ({ ...current, ...update }));
  }

  function validate() {
    updateState({ attempted: true });
    if (!hasName) {
      nameRef.current?.focus();
      return false;
    }
    if (!selectedOption) {
      document.getElementById("vote-options")?.focus();
      return false;
    }
    return true;
  }

  function openConfirmation() {
    if (validate()) updateState({ confirmOpen: true });
  }

  function closeConfirmation() {
    updateState({ confirmOpen: false });
    castButtonRef.current?.focus();
  }

  async function submitVote() {
    if (!selectedOption || !voterToken) return;

    setCastError(false);
    try {
      await castVote.mutateAsync({
        pollId,
        optionId: selectedOption.id,
        voterName: state.name.trim(),
        voterAvatar: { seed: state.face || FACE_SEEDS[0], tint: activeTint },
        voterToken,
      });
    } catch {
      setCastError(true);
      updateState({ confirmOpen: false });
      requestAnimationFrame(() => castButtonRef.current?.focus());
      return;
    }
    await votePage.refetch();
    setCastSuccess(true);
    updateState({ confirmOpen: false });
  }

  if (votePage.isPending || !voterToken) return <LoadingState />;
  if (votePage.isError && votePage.error?.data?.code === "NOT_FOUND") {
    return <MissingPoll />;
  }
  // A failed background poll keeps its last data, so only a poll that never
  // loaded counts as missing.
  if (!votePage.data || !poll)
    return (
      <StateMessage
        title="This poll is missing."
        body="Ask the person who shared it for a fresh link."
      />
    );
  if (poll.status !== "open" && votePage.data.reveal)
    return (
      <SettledRevealView reveal={votePage.data.reveal} isCreator={false} />
    );
  if (poll.status !== "open")
    return (
      <StateMessage
        title="Voting has closed."
        body="This poll is no longer accepting votes."
      />
    );
  if (votePage.data.race && votePage.data.me)
    return (
      <VoterRace
        pollId={pollId}
        voterToken={voterToken}
        poll={poll}
        race={votePage.data.race}
        me={votePage.data.me}
        justCast={castSuccess}
        pendingLabel={votePage.data.mySuggestion?.label ?? null}
      />
    );
  // The vote is saved even if the refresh that follows it failed.
  if (castSuccess)
    return (
      <CastReceipt
        name={state.name.trim()}
        option={selectedOption?.label ?? "your choice"}
      />
    );

  return (
    <div className="min-h-full bg-cream px-5 pb-32 text-cocoa sm:px-8">
      <DocumentTitle title={`Cast your vote · ${poll.title} · Tiebreak`} />
      <div className="mx-auto flex min-h-full w-full max-w-[375px] flex-col">
        <header className="flex flex-col gap-3 pt-5">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex size-[22px] items-center justify-center rounded-full border-[2.5px] border-cocoa bg-tangerine text-cream-bright"
            >
              ✓
            </span>
            <span className="font-display font-extrabold text-[1.1875rem] tracking-tight">
              tiebreak
            </span>
          </div>
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-teal-soft px-3.5 py-2 font-display font-extrabold text-xs uppercase tracking-[0.06em]">
            <span aria-hidden="true" className="size-2 rounded-full bg-teal" />
            Voting open · closes {formatClosingShort(poll.closesAt)}
          </p>
        </header>

        <main className="flex-1 pt-4" {...MAIN_CONTENT}>
          <h1 className="font-display font-extrabold text-[2rem] leading-tight tracking-tight [text-shadow:0.045em_0.045em_0_var(--color-butter)]">
            {poll.title}
          </h1>

          <section
            aria-label="Who’s voting"
            className="mt-6 rounded-[22px] border-[2.5px] border-cocoa bg-card p-5"
          >
            <Label htmlFor="voter-name">Your name</Label>
            <Input
              ref={nameRef}
              id="voter-name"
              className={`!h-12 mt-2 min-h-12 rounded-full bg-cream ${focusRing} ${state.attempted && !hasName ? "border-[2.5px] border-cocoa" : ""}`}
              value={state.name}
              required
              autoComplete="name"
              aria-invalid={state.attempted && !hasName ? true : undefined}
              aria-describedby={
                state.attempted && !hasName ? "voter-name-error" : undefined
              }
              placeholder="Type your name"
              onChange={(event) => updateState({ name: event.target.value })}
            />
            {state.attempted && !hasName ? (
              <ErrorMessage id="voter-name-error">
                Add a name so the crew knows who voted
              </ErrorMessage>
            ) : null}

            <p className="mt-5 mb-2.5 font-body font-bold text-[0.9375rem]">
              Pick a face
            </p>
            <div
              role="radiogroup"
              aria-label="Pick a face"
              className="grid grid-cols-6 gap-1.5"
            >
              {FACE_SEEDS.map((seed, index) => (
                <FaceButton
                  key={seed}
                  seed={seed}
                  index={index}
                  tint={activeTint}
                  selected={state.face === seed}
                  onSelect={() => updateState({ face: seed })}
                />
              ))}
            </div>

            <p className="mt-5 mb-2.5 font-body font-bold text-[0.9375rem]">
              Pick a colour
            </p>
            <div
              role="radiogroup"
              aria-label="Pick a colour"
              className="flex gap-2.5"
            >
              {TINTS.map((tint) => (
                // biome-ignore lint/a11y/useSemanticElements: the handoff requires button radio swatches
                <button
                  key={tint}
                  type="button"
                  role="radio"
                  aria-checked={state.tint === tint}
                  aria-label={TINT_LABELS[tint]}
                  className={`size-11 rounded-full border-[2.5px] border-cocoa-faint ${focusRing} ${state.tint === tint ? "border-cocoa shadow-[inset_0_0_0_3px_var(--color-card)]" : ""}`}
                  style={{ backgroundColor: `#${tint}` }}
                  onClick={() => updateState({ tint })}
                />
              ))}
            </div>
          </section>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              openConfirmation();
            }}
          >
            <fieldset
              id="vote-options"
              tabIndex={-1}
              className="mt-5 min-w-0 border-0 p-0 outline-none focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2"
              aria-describedby={
                state.attempted && !selectedOption ? "option-error" : undefined
              }
            >
              <legend className="pb-3 font-body font-bold text-[1.0625rem]">
                Pick one
              </legend>
              <div className="grid gap-2.5">
                {poll.options
                  .toSorted((a, b) => a.displayOrder - b.displayOrder)
                  .map((option) => {
                    const selected = state.optionId === option.id;
                    return (
                      <label
                        key={option.id}
                        className={`relative flex min-h-[60px] cursor-pointer items-center gap-3.5 rounded-[22px] border-[2.5px] border-cocoa px-[18px] py-3.5 focus-within:outline-[3px] focus-within:outline-teal focus-within:outline-offset-2 ${selected ? "bg-teal shadow-[inset_0_-2px_0_var(--color-teal-deep)]" : "bg-card"}`}
                      >
                        <input
                          className="absolute size-11 opacity-0"
                          type="radio"
                          name="poll-option"
                          value={option.id}
                          checked={selected}
                          onChange={() => updateState({ optionId: option.id })}
                        />
                        <span
                          aria-hidden="true"
                          className={`flex size-[26px] shrink-0 items-center justify-center rounded-full border-[2.5px] ${selected ? "border-cream bg-teal-deep text-cream" : "border-cocoa bg-cream"}`}
                        >
                          {selected ? "✓" : ""}
                        </span>
                        <span
                          className={`font-body font-extrabold text-[1.0625rem] ${selected ? "text-cream" : "text-cocoa"}`}
                        >
                          {option.label}
                        </span>
                      </label>
                    );
                  })}
              </div>
            </fieldset>
            {state.attempted && !selectedOption ? (
              <ErrorMessage id="option-error">
                Pick an option before you cast
              </ErrorMessage>
            ) : null}
          </form>

          {poll.suggestionsEnabled ? (
            <SuggestionEntry
              pollId={pollId}
              voterToken={voterToken}
              creatorName={poll.creatorName}
              name={state.name}
              onNameChange={(name) => updateState({ name })}
              avatar={{ seed: state.face || FACE_SEEDS[0], tint: activeTint }}
              pendingLabel={votePage.data.mySuggestion?.label ?? null}
            />
          ) : null}

          <p className="mt-5 font-body text-cocoa-soft text-sm leading-body">
            Votes are final — you’ll confirm before it counts.
          </p>
          {castError ? (
            <p
              role="alert"
              aria-live="polite"
              className="mt-4 rounded-2xl border-[2.5px] border-cocoa bg-card p-4 font-body font-bold"
            >
              Could not cast your vote. Try again.
            </p>
          ) : null}
        </main>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            openConfirmation();
          }}
        >
          <div className="sticky bottom-0 z-10 mx-auto w-full max-w-[375px] bg-gradient-to-b from-transparent via-cream/90 to-cream px-5 pt-5 pb-5">
            <Button
              ref={castButtonRef}
              type="submit"
              disabled={!ready || castVote.isPending}
              className={`min-h-14 w-full px-5 text-[1.0625rem] disabled:bg-cream-deep disabled:text-cocoa-soft disabled:opacity-100 disabled:shadow-none ${focusRing}`}
            >
              {ready
                ? `Cast my vote for ${selectedOption?.label}`
                : "Cast my vote"}
            </Button>
          </div>
        </form>
      </div>

      <Dialog
        open={state.confirmOpen}
        onOpenChange={(open) =>
          open ? updateState({ confirmOpen: true }) : closeConfirmation()
        }
      >
        <DialogContent
          role="dialog"
          aria-modal="true"
          showCloseButton={false}
          className="fixed inset-x-0 top-auto bottom-0 mx-auto w-[calc(100%-2.5rem)] max-w-[335px] translate-x-0 translate-y-0 gap-0 rounded-[26px] border-[2.5px] border-cocoa bg-card p-[26px_22px_22px] text-cocoa sm:bottom-5"
        >
          <DialogTitle className="font-display font-extrabold text-[1.625rem] leading-tight tracking-tight">
            Lock in your vote?
          </DialogTitle>
          <DialogDescription className="mt-3 font-body text-base text-cocoa-soft leading-body">
            One vote each, and it’s final — you can’t change it once it lands.
          </DialogDescription>
          <div className="mt-[18px] rounded-[18px] border-[2.5px] border-cocoa bg-cream-deep p-4">
            <p className="font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.06em]">
              Your pick
            </p>
            <p className="mt-2 font-body font-extrabold text-lg leading-tight">
              {selectedOption?.label}
            </p>
            <p className="mt-2.5 inline-flex items-center gap-2 font-body text-cocoa-soft text-sm">
              <span
                aria-hidden="true"
                className="size-[22px] rounded-full border-2 border-cocoa bg-center bg-cover"
                style={{
                  backgroundColor: `#${activeTint}`,
                  backgroundImage: `url(${getAvatarUrl(state.face || FACE_SEEDS[0], activeTint)})`,
                }}
              />
              Voting as {state.name.trim()}
            </p>
          </div>
          <div className="mt-5 grid gap-2.5">
            <Button
              ref={confirmButtonRef}
              type="button"
              className={`min-h-[52px] bg-teal text-cream shadow-press-teal ${focusRing}`}
              onClick={() => void submitVote()}
            >
              Yes, cast it
            </Button>
            <DialogClose
              render={
                <Button
                  ref={goBackButtonRef}
                  type="button"
                  variant="outline"
                  className={`min-h-12 ${focusRing}`}
                />
              }
            >
              Go back
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FaceButton({
  seed,
  index,
  tint,
  selected,
  onSelect,
}: {
  seed: string;
  index: number;
  tint: Tint;
  selected: boolean;
  onSelect: () => void;
}) {
  const [failed, setFailed] = useState(false);
  return (
    // biome-ignore lint/a11y/useSemanticElements: the handoff requires circular button radios
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`Face ${index + 1}`}
      className={`aspect-square overflow-hidden rounded-full border-2 p-0 ${focusRing} ${selected ? "border-[3px] border-cocoa shadow-[0_0_0_3px_var(--color-butter)]" : "border-cocoa-faint"}`}
      style={{ backgroundColor: `#${tint}` }}
      onClick={onSelect}
    >
      {failed ? null : (
        // biome-ignore lint/performance/noImgElement: DiceBear URL needs native error fallback
        <img
          alt=""
          className="size-full rounded-full object-cover"
          src={getAvatarUrl(seed, tint)}
          onError={() => setFailed(true)}
        />
      )}
    </button>
  );
}

function ErrorMessage({ id, children }: { id: string; children: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="mt-2 font-body font-bold text-cocoa text-sm"
    >
      {children}
    </p>
  );
}

function CastReceipt({ name, option }: { name: string; option: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <main
      className="min-h-full bg-cream px-5 pt-16 text-center text-cocoa"
      {...MAIN_CONTENT}
    >
      <div className="mx-auto max-w-form rounded-[22px] border-[2.5px] border-cocoa bg-teal-soft p-6">
        <h1
          ref={heading}
          tabIndex={-1}
          className={`font-display font-extrabold text-[1.75rem] leading-tight ${focusRing}`}
        >
          Vote counted, {name}
        </h1>
        <p className="mt-3 font-body font-bold">You picked {option}</p>
        <p className="mt-2 font-body text-cocoa-soft">
          The race will show up here in a moment.
        </p>
      </div>
    </main>
  );
}

function LoadingState() {
  return (
    <main
      aria-label="Loading poll"
      className="min-h-full bg-cream px-5 pt-10"
      {...MAIN_CONTENT}
    >
      <div className="mx-auto h-10 max-w-[375px] rounded-full bg-cream-deep" />
    </main>
  );
}

function StateMessage({ title, body }: { title: string; body: string }) {
  return (
    <main
      className="min-h-full bg-cream px-5 pt-16 text-center"
      {...MAIN_CONTENT}
    >
      <div className="mx-auto max-w-form rounded-[22px] border-[2.5px] border-cocoa bg-card p-6">
        <h1 className="font-display font-extrabold text-3xl">{title}</h1>
        <p
          role="status"
          aria-live="polite"
          className="mt-3 font-body text-cocoa-soft"
        >
          {body}
        </p>
      </div>
    </main>
  );
}
