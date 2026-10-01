"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "@tiebreak-app/ui/components/button";
import { Input } from "@tiebreak-app/ui/components/input";
import { Label } from "@tiebreak-app/ui/components/label";
import { Wordmark } from "@tiebreak-app/ui/components/wordmark";
import { useRef, useState } from "react";

import { trpc } from "@/utils/trpc";

type PollMode = "single" | "multi";
type Errors = Record<string, string>;
type CreatedPoll = {
  title: string;
  shareUrl: string;
  closesAt: string;
};
const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";
const invalidField = "aria-invalid:border-[3px]";

function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

export default function CreatePoll() {
  const [title, setTitle] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [closingDate, setClosingDate] = useState(tomorrow);
  const [closingTime, setClosingTime] = useState("19:00");
  const [mode, setMode] = useState<PollMode>("single");
  const [maxChoices, setMaxChoices] = useState("2");
  const [suggestionsEnabled, setSuggestionsEnabled] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [createdPoll, setCreatedPoll] = useState<CreatedPoll | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const createPollMutation = useMutation(trpc.polls.create.mutationOptions());
  const titleRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLInputElement | null>>([]);
  const optionsGroupRef = useRef<HTMLFieldSetElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);
  const maxChoicesRef = useRef<HTMLInputElement>(null);

  function updateOption(index: number, value: string) {
    setOptions((current) =>
      current.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    );
  }

  function validate() {
    const nextErrors: Errors = {};
    const trimmedOptions = options.map((option) => option.trim());

    if (!title.trim()) nextErrors.title = "Add a question first.";
    if (options.length < 2) nextErrors.options = "Add at least two options.";
    if (options.length > 10)
      nextErrors.options = "Use no more than ten options.";

    trimmedOptions.forEach((option, index) => {
      if (!option) nextErrors[`option-${index}`] = "Add an option.";
    });

    const duplicate = new Set<string>();
    trimmedOptions.forEach((option, index) => {
      const key = option.toLowerCase();
      if (
        key &&
        trimmedOptions.filter((value) => value.toLowerCase() === key).length > 1
      ) {
        duplicate.add(`option-${index}`);
      }
    });
    duplicate.forEach((key) => {
      nextErrors[key] = "Options must be unique.";
    });

    if (!closingDate) nextErrors.closingDate = "Choose a closing date.";
    if (!closingTime) nextErrors.closingTime = "Choose a closing time.";
    if (closingDate && closingTime) {
      const closesAt = new Date(`${closingDate}T${closingTime}`);
      if (Number.isNaN(closesAt.getTime()) || closesAt <= new Date()) {
        nextErrors.closingDate = "Choose a future closing time.";
        nextErrors.closingTime = "Choose a future closing time.";
      }
    }

    if (mode === "multi") {
      const limit = Number(maxChoices);
      if (!Number.isInteger(limit) || limit < 2 || limit > options.length) {
        nextErrors.maxChoices =
          "The pick limit cannot exceed the options or be less than two.";
      }
    }

    setErrors(nextErrors);

    const targets = errorTargets(nextErrors);
    const firstInvalid = [
      titleRef.current,
      optionsGroupRef.current,
      ...optionRefs.current,
      dateRef.current,
      timeRef.current,
      mode === "multi" ? maxChoicesRef.current : null,
    ].find((element) => element && targets[element.id]);

    firstInvalid?.focus();
    return Object.keys(nextErrors).length === 0;
  }

  async function submitPoll() {
    if (isSubmitting || !validate()) return;

    setSubmitError(false);
    setIsSubmitting(true);
    try {
      const result = await createPollMutation.mutateAsync({
        title: title.trim(),
        options: options.map((option) => option.trim()),
        closesAt: new Date(`${closingDate}T${closingTime}`).toISOString(),
        type: mode,
        maxChoices: mode === "single" ? 1 : Number(maxChoices),
        suggestionsEnabled,
      });
      setCreatedPoll(result);
    } catch {
      setSubmitError(true);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-full bg-cream-deep px-3 py-5 text-cocoa sm:px-8 sm:py-10">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10 focus:rounded-full focus:bg-card focus:px-4 focus:py-3 focus:font-body focus:font-bold focus:text-cocoa"
        href="#main-content"
      >
        Skip to content
      </a>
      <div
        className="mx-auto w-full max-w-[80rem] overflow-hidden rounded-[26px] border-[2.5px] border-cocoa bg-cream"
        data-testid="poll-create-frame"
      >
        <nav
          className="flex min-h-[var(--nav-height)] items-center border-cream-edge border-b-2 border-dashed px-5 sm:px-8"
          aria-label="Poll creation"
        >
          <Wordmark className={focusRing} />
          <span
            aria-label="Your account"
            className="ml-auto size-10 rounded-full border-[2.5px] border-cocoa bg-center bg-cover bg-teal-soft"
            role="img"
            style={{
              backgroundImage:
                "url(https://api.dicebear.com/9.x/micah/svg?seed=You&backgroundColor=cbe2d8)",
            }}
          />
        </nav>
        <main
          id="main-content"
          className={
            createdPoll
              ? "px-5 pt-14 pb-16 sm:px-8"
              : "px-5 pt-10 pb-14 sm:px-8"
          }
        >
          {createdPoll ? (
            <ShareState poll={createdPoll} />
          ) : (
            <form
              className="mx-auto w-full max-w-form"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void submitPoll();
              }}
            >
              <h1 className="font-display font-extrabold text-[2.5rem] leading-tight tracking-tight [text-shadow:0.04em_0.04em_0_var(--color-butter)]">
                New poll
              </h1>

              <div className="mt-7">
                <Label htmlFor="poll-title">What are you deciding?</Label>
                <Input
                  ref={titleRef}
                  id="poll-title"
                  className={`mt-2 rounded-full ${focusRing} ${invalidField}`}
                  value={title}
                  required
                  aria-describedby={
                    errors.title ? "poll-title-error" : undefined
                  }
                  aria-invalid={errors.title ? true : undefined}
                  onChange={(event) => setTitle(event.target.value)}
                />
                <ErrorMessage id="poll-title-error" message={errors.title} />
              </div>

              <fieldset
                ref={optionsGroupRef}
                id="options-group"
                tabIndex={-1}
                className={`mt-7 min-w-0 border-0 p-0 ${focusRing}`}
                aria-invalid={errors.options ? true : undefined}
                aria-describedby={errors.options ? "options-error" : undefined}
              >
                <legend className="font-body font-bold text-base">
                  Options
                </legend>
                <p className="mt-1 font-body text-cocoa-soft text-sm">
                  {options.length} of 10 · minimum 2
                </p>
                <div className="mt-3 grid gap-2.5">
                  {options.map((option, index) => {
                    const errorId = `option-${index}-error`;
                    const error = errors[`option-${index}`];
                    return (
                      <div className="flex items-start gap-2.5" key={index}>
                        <div className="min-w-0 flex-1">
                          <Label
                            className="sr-only"
                            htmlFor={`option-${index}`}
                          >
                            Option {index + 1}
                          </Label>
                          <Input
                            ref={(element) => {
                              optionRefs.current[index] = element;
                            }}
                            id={`option-${index}`}
                            className={`rounded-full ${focusRing} ${invalidField}`}
                            value={option}
                            required
                            aria-describedby={error ? errorId : undefined}
                            aria-invalid={error ? true : undefined}
                            onChange={(event) =>
                              updateOption(index, event.target.value)
                            }
                          />
                          <ErrorMessage id={errorId} message={error} />
                        </div>
                        <button
                          type="button"
                          className={`mt-1 flex size-11 shrink-0 items-center justify-center rounded-full border-[2.5px] border-cocoa bg-card font-display font-extrabold text-xl hover:bg-cream-deep disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
                          aria-label={`Remove option ${index + 1}`}
                          disabled={options.length <= 2}
                          onClick={() =>
                            setOptions((current) =>
                              current.filter(
                                (_, optionIndex) => optionIndex !== index,
                              ),
                            )
                          }
                        >
                          <span aria-hidden="true">−</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className={`mt-3 min-h-12 border-cocoa-faint border-dashed font-body font-bold ${focusRing}`}
                  disabled={options.length >= 10}
                  onClick={() => setOptions((current) => [...current, ""])}
                >
                  <span
                    aria-hidden="true"
                    className="font-display text-xl leading-none"
                  >
                    +
                  </span>
                  Add an option
                </Button>
                <ErrorMessage id="options-error" message={errors.options} />
              </fieldset>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="closing-date">Closing date</Label>
                  <Input
                    ref={dateRef}
                    id="closing-date"
                    className={`mt-2 rounded-full ${focusRing} ${invalidField}`}
                    type="date"
                    value={closingDate}
                    required
                    aria-describedby={
                      errors.closingDate ? "closing-date-error" : undefined
                    }
                    aria-invalid={errors.closingDate ? true : undefined}
                    onChange={(event) => setClosingDate(event.target.value)}
                  />
                  <ErrorMessage
                    id="closing-date-error"
                    message={errors.closingDate}
                  />
                </div>
                <div>
                  <Label htmlFor="closing-time">Closing time</Label>
                  <Input
                    ref={timeRef}
                    id="closing-time"
                    className={`mt-2 rounded-full ${focusRing} ${invalidField}`}
                    type="time"
                    value={closingTime}
                    required
                    aria-describedby={
                      errors.closingTime ? "closing-time-error" : undefined
                    }
                    aria-invalid={errors.closingTime ? true : undefined}
                    onChange={(event) => setClosingTime(event.target.value)}
                  />
                  <ErrorMessage
                    id="closing-time-error"
                    message={errors.closingTime}
                  />
                </div>
              </div>

              <fieldset className="mt-7 min-w-0 border-0 p-0">
                <legend className="pb-3 font-body font-bold text-base">
                  How many picks?
                </legend>
                <div
                  className="flex flex-wrap gap-2.5"
                  role="radiogroup"
                  aria-label="How many picks"
                >
                  <label
                    className={`inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-[2.5px] border-cocoa px-5 font-body font-bold focus-within:outline-[3px] focus-within:outline-teal focus-within:outline-offset-2 ${mode === "single" ? "bg-teal text-cream" : "bg-card hover:bg-cream-deep"}`}
                  >
                    <input
                      className="sr-only"
                      type="radio"
                      name="poll-mode"
                      value="single"
                      checked={mode === "single"}
                      onChange={() => setMode("single")}
                    />
                    {mode === "single" ? (
                      <span aria-hidden="true">✓</span>
                    ) : null}
                    One vote each
                  </label>
                  <label
                    className={`inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-[2.5px] border-cocoa px-5 font-body font-bold focus-within:outline-[3px] focus-within:outline-teal focus-within:outline-offset-2 ${mode === "multi" ? "bg-teal text-cream" : "bg-card hover:bg-cream-deep"}`}
                  >
                    <input
                      className="sr-only"
                      type="radio"
                      name="poll-mode"
                      value="multi"
                      checked={mode === "multi"}
                      onChange={() => setMode("multi")}
                    />
                    Pick up to N
                  </label>
                </div>
                {mode === "multi" ? (
                  <div className="mt-3 max-w-40">
                    <Label htmlFor="max-choices">Maximum picks</Label>
                    <Input
                      ref={maxChoicesRef}
                      id="max-choices"
                      className={`mt-2 rounded-full ${focusRing} ${invalidField}`}
                      type="number"
                      min={2}
                      max={options.length}
                      value={maxChoices}
                      aria-describedby={
                        errors.maxChoices ? "max-choices-error" : undefined
                      }
                      aria-invalid={errors.maxChoices ? true : undefined}
                      onChange={(event) => setMaxChoices(event.target.value)}
                    />
                    <ErrorMessage
                      id="max-choices-error"
                      message={errors.maxChoices}
                    />
                  </div>
                ) : null}
              </fieldset>

              <div className="mt-7 flex items-center gap-5 rounded-[22px] border-[2.5px] border-cocoa bg-card p-5">
                <div className="flex-1">
                  <p className="font-body font-bold text-md">
                    Let voters suggest options
                  </p>
                  <p className="mt-1 font-body text-cocoa-soft text-sm leading-body">
                    Suggestions land with you first — nothing hits the ballot
                    until you approve it.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label="Let voters suggest options"
                  aria-checked={suggestionsEnabled}
                  className={`flex h-10 w-[68px] shrink-0 items-center rounded-full border-[2.5px] border-cocoa p-0.5 transition-colors ${focusRing} ${suggestionsEnabled ? "justify-end bg-teal" : "justify-start bg-cream-deep"}`}
                  onClick={() => setSuggestionsEnabled((current) => !current)}
                >
                  <span
                    aria-hidden="true"
                    className="block size-7 rounded-full border-2 border-cocoa bg-cream"
                  />
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting || createPollMutation.isPending}
                  className={`min-h-14 px-8 text-md ${focusRing}`}
                >
                  {isSubmitting ? "Creating poll..." : "Create poll"}
                </Button>
                <a
                  className={`font-body font-bold text-base text-cocoa ${focusRing}`}
                  href="/dashboard"
                >
                  Cancel
                </a>
              </div>
              {submitError ? (
                <div
                  aria-label="Poll creation failed"
                  className="mt-4 flex flex-wrap items-center gap-3 rounded-[16px] border-[2.5px] border-cocoa bg-card p-4 font-body text-cocoa"
                  role="alert"
                >
                  <span>Could not create your poll. Try again.</span>
                  <button
                    className={`font-body font-bold underline ${focusRing}`}
                    type="button"
                    onClick={() => void submitPoll()}
                  >
                    Try again
                  </button>
                </div>
              ) : null}
            </form>
          )}
        </main>
      </div>
    </div>
  );
}

function ShareState({ poll }: { poll: CreatedPoll }) {
  const [copyStatus, setCopyStatus] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(poll.shareUrl);
      setCopyStatus("Link copied");
    } catch {
      setCopyStatus("");
    }
  }

  return (
    <div className="mx-auto w-full max-w-form text-center">
      <p className="mx-auto inline-flex items-center gap-2 rounded-full bg-teal-soft px-4 py-2 font-display font-extrabold text-sm uppercase tracking-[0.06em]">
        <svg
          aria-hidden="true"
          data-testid="poll-created-icon"
          fill="none"
          height="13"
          viewBox="0 0 24 24"
          width="13"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="m4 13 5 5L20 6"
            stroke="#1F7367"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4.5"
          />
        </svg>
        Poll created
      </p>
      <h1 className="mt-5 break-words font-display font-extrabold text-[2.5rem] leading-tight tracking-tight [text-shadow:0.04em_0.04em_0_var(--color-butter)] sm:text-5xl">
        {poll.title}
      </h1>
      <p className="mt-4 font-body text-cocoa-soft text-lg">
        Paste this into the chat.
      </p>

      <div className="mt-7 flex items-center gap-4 rounded-full border-[2.5px] border-cocoa bg-card py-3.5 pr-4 pl-7">
        <p
          className="min-w-0 flex-1 truncate text-left font-body font-bold text-md"
          data-testid="poll-share-url"
          title={poll.shareUrl}
        >
          {poll.shareUrl}
        </p>
        <Button
          type="button"
          className={`min-h-13 bg-tangerine px-7 text-cream-bright shadow-none hover:bg-tangerine-hover ${focusRing}`}
          onClick={copyLink}
        >
          <svg
            aria-hidden="true"
            data-testid="copy-link-icon"
            fill="none"
            height="17"
            viewBox="0 0 24 24"
            width="17"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              height="12"
              rx="2.5"
              stroke="currentColor"
              strokeWidth="2.3"
              width="11"
              x="9"
              y="9"
            />
            <path
              d="M15 5.5A2.5 2.5 0 0 0 12.5 3h-6A3.5 3.5 0 0 0 3 6.5v8"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.3"
            />
          </svg>
          Copy link
        </Button>
      </div>

      <p
        className="mt-3 min-h-[1.375rem] font-body font-bold text-sm text-teal"
        role="status"
      >
        {copyStatus}
      </p>

      <a
        className={`mt-5 inline-flex min-h-12 items-center rounded-full border-[2.5px] border-cocoa bg-card px-7 font-body font-bold ${focusRing}`}
        href="/dashboard"
      >
        Back to dashboard
      </a>

      <p className="mx-auto mt-7 max-w-[30rem] font-body text-cocoa-soft text-sm leading-body">
        Voting closes {formatClosing(poll.closesAt)}. Anyone with the link can
        vote — no account needed.
      </p>
    </div>
  );
}

function formatClosing(closesAt: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(closesAt));
}

function ErrorMessage({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="mt-1 font-body text-cocoa text-sm" role="alert">
      {message}
    </p>
  ) : null;
}

function errorTargets(errors: Errors): Record<string, string | undefined> {
  return {
    "poll-title": errors.title,
    "options-group": errors.options,
    "option-0": errors["option-0"],
    "option-1": errors["option-1"],
    "option-2": errors["option-2"],
    "option-3": errors["option-3"],
    "option-4": errors["option-4"],
    "option-5": errors["option-5"],
    "option-6": errors["option-6"],
    "option-7": errors["option-7"],
    "option-8": errors["option-8"],
    "option-9": errors["option-9"],
    "closing-date": errors.closingDate,
    "closing-time": errors.closingTime,
    "max-choices": errors.maxChoices,
  };
}
