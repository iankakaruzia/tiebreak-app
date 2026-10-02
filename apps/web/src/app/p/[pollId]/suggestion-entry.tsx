"use client";

import { useMutation } from "@tanstack/react-query";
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
import { useRef, useState } from "react";
import { trpc } from "@/utils/trpc";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";
const AUTHORED_ERROR_CODES = new Set(["CONFLICT", "FORBIDDEN"]);

function sendErrorMessage(error: unknown) {
  const candidate = error as { data?: { code?: string }; message?: string };
  return candidate.data?.code &&
    AUTHORED_ERROR_CODES.has(candidate.data.code) &&
    candidate.message
    ? candidate.message
    : "Could not send your suggestion. Try again.";
}

export function SuggestionEntry({
  pollId,
  voterToken,
  creatorName,
  name,
  onNameChange,
  avatar,
  pendingLabel,
}: {
  pollId: string;
  voterToken: string;
  creatorName: string;
  name: string;
  onNameChange: (name: string) => void;
  avatar: { seed: string; tint: string };
  pendingLabel: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [idea, setIdea] = useState("");
  const [sentLabel, setSentLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const ideaRef = useRef<HTMLInputElement>(null);
  const waitingRef = useRef<HTMLParagraphElement>(null);
  const suggest = useMutation(trpc.polls.suggest.mutationOptions());

  const waitingLabel = sentLabel ?? pendingLabel;
  const canSend =
    idea.trim().length > 0 && name.trim().length > 0 && !suggest.isPending;

  async function send() {
    setError(null);
    try {
      const sent = await suggest.mutateAsync({
        pollId,
        label: idea.trim(),
        voterName: name.trim(),
        voterAvatar: avatar,
        voterToken,
      });
      setSentLabel(sent.label);
      setIdea("");
      setOpen(false);
    } catch (cause) {
      setError(sendErrorMessage(cause));
    }
  }

  return (
    <div className="mt-3">
      {waitingLabel ? (
        <p
          ref={waitingRef}
          tabIndex={-1}
          className={`rounded-[18px] bg-cream-deep px-4 py-3 font-body text-[0.9375rem] text-cocoa ${focusRing}`}
        >
          Your suggestion “{waitingLabel}” is waiting on {creatorName}.
        </p>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          className={`min-h-11 w-full font-body font-bold text-[0.9375rem] text-cocoa underline decoration-dashed underline-offset-4 ${focusRing}`}
          onClick={() => setOpen(true)}
        >
          Suggest something else
        </button>
      )}
      <p role="status" className="sr-only">
        {sentLabel
          ? `Suggestion sent. ${creatorName} decides if it joins the ballot.`
          : ""}
      </p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          role="dialog"
          aria-modal="true"
          showCloseButton={false}
          initialFocus={ideaRef}
          finalFocus={() => waitingRef.current ?? triggerRef.current}
          className="fixed inset-x-0 top-auto bottom-0 mx-auto w-[calc(100%-2.5rem)] max-w-[335px] translate-x-0 translate-y-0 gap-0 rounded-[26px] border-[2.5px] border-cocoa bg-card p-[26px_22px_22px] text-cocoa sm:bottom-5"
        >
          <DialogTitle className="font-display font-extrabold text-[1.625rem] leading-tight tracking-tight">
            Suggest something else
          </DialogTitle>
          <DialogDescription className="mt-3 font-body text-base text-cocoa-soft leading-body">
            {creatorName} decides if it joins the ballot. If it does, it starts
            at 0 votes.
          </DialogDescription>
          <form
            className="mt-[18px] grid gap-2.5"
            onSubmit={(event) => {
              event.preventDefault();
              if (canSend) void send();
            }}
          >
            <Label htmlFor="suggestion-idea">Your idea</Label>
            <Input
              ref={ideaRef}
              id="suggestion-idea"
              className={`!h-12 min-h-12 rounded-full bg-cream ${focusRing}`}
              value={idea}
              maxLength={80}
              required
              aria-describedby={error ? "suggestion-error" : undefined}
              onChange={(event) => setIdea(event.target.value)}
            />
            <Label className="mt-2" htmlFor="suggestion-name">
              Your name
            </Label>
            <Input
              id="suggestion-name"
              className={`!h-12 min-h-12 rounded-full bg-cream ${focusRing}`}
              value={name}
              required
              autoComplete="name"
              onChange={(event) => onNameChange(event.target.value)}
            />
            {error ? (
              <p
                id="suggestion-error"
                role="alert"
                className="font-body font-bold text-cocoa text-sm"
              >
                {error}
              </p>
            ) : null}
            <Button
              type="submit"
              disabled={!canSend}
              className={`mt-2.5 min-h-[52px] border-[2.5px] bg-teal text-cream shadow-press-teal hover:bg-teal-deep disabled:bg-cream-deep disabled:text-cocoa-soft disabled:opacity-100 disabled:shadow-none ${focusRing}`}
            >
              Send suggestion
            </Button>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  className={`min-h-12 border-[2.5px] ${focusRing}`}
                />
              }
            >
              Cancel
            </DialogClose>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
