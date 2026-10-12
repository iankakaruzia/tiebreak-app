import Link from "next/link";

import { MAIN_CONTENT } from "@/components/main-content";

import sampleData from "../../../../../data/sample-polls.json";

type SamplePoll = (typeof sampleData.polls)[number];

function voteCount(poll: SamplePoll) {
  return poll.votes.filter((vote) => {
    const option = poll.options.find((item) => item.id === vote.optionId);
    return option?.suggestionStatus !== "pending";
  }).length;
}

function pendingCount(poll: SamplePoll) {
  return poll.options.filter((option) => option.suggestionStatus === "pending")
    .length;
}

function PollCard({
  poll,
  featured = false,
}: {
  poll: SamplePoll;
  featured?: boolean;
}) {
  const votes = voteCount(poll);
  const suggestions = pendingCount(poll);

  return (
    <article
      className={`rounded-[22px] border-[2.5px] p-5 sm:p-6 ${
        poll.status === "settled"
          ? "border-cocoa-faint bg-cream-deep"
          : "border-cocoa bg-card"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 font-display font-extrabold text-xs uppercase tracking-[0.06em]">
        <span className="inline-flex min-h-7 items-center gap-2 rounded-full bg-teal-soft px-3 text-teal-deep">
          <span className="size-2 rounded-full bg-teal" />
          {poll.status === "open" ? "Open" : "Settled"}
        </span>
        {featured ? (
          <span className="inline-flex min-h-7 items-center rounded-full border-2 border-cocoa bg-tangerine-deep px-3 text-cream-bright">
            Closing soonest
          </span>
        ) : null}
      </div>
      <h2 className="mt-4 text-pretty font-display font-extrabold text-xl leading-tight">
        {poll.title}
      </h2>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-body font-bold text-cocoa-soft text-sm">
        <span className="tabular-nums">
          {votes} {votes === 1 ? "vote" : "votes"}
        </span>
        {poll.status === "open" ? (
          <span>Voting is open</span>
        ) : (
          <span>Result settled</span>
        )}
        {suggestions > 0 ? (
          <span className="rounded-full bg-butter px-3 py-1 text-cocoa">
            {suggestions} suggestion waiting
          </span>
        ) : null}
      </div>
    </article>
  );
}

export default function GuestDashboard() {
  const openPolls = sampleData.polls.filter((poll) => poll.status === "open");
  const settledPolls = sampleData.polls.filter(
    (poll) => poll.status === "settled",
  );
  const featured = openPolls[0];
  const remainingOpen = openPolls.slice(1);

  return (
    <main
      className="min-h-full bg-cream px-5 pt-10 pb-16 text-cocoa sm:px-8 sm:pt-14"
      {...MAIN_CONTENT}
    >
      <div className="mx-auto w-full max-w-page">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="font-display font-extrabold text-teal-deep text-xs uppercase tracking-[0.08em]">
              Guest sample
            </p>
            <h1 className="mt-2 font-display font-extrabold text-[clamp(2.4rem,6vw,4rem)] leading-tight tracking-[-0.025em] [text-shadow:0.04em_0.04em_0_var(--color-butter)]">
              Morgan&apos;s polls
            </h1>
            <p className="mt-3 max-w-xl font-body text-cocoa-soft text-lg leading-body">
              A read-only look at a crew mid-decision. Nothing here needs an
              account.
            </p>
          </div>
          <LinkBack />
        </div>

        {featured ? (
          <section aria-labelledby="featured-poll" className="mt-10">
            <h2
              className="font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.08em]"
              id="featured-poll"
            >
              Featured poll
            </h2>
            <div className="mt-3 max-w-4xl">
              <PollCard featured poll={featured} />
            </div>
          </section>
        ) : null}

        <section aria-labelledby="still-open" className="mt-10">
          <h2
            className="font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.08em]"
            id="still-open"
          >
            Still open
          </h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {remainingOpen.map((poll) => (
              <PollCard key={poll.id} poll={poll} />
            ))}
          </div>
        </section>

        <section aria-labelledby="settled" className="mt-10">
          <h2
            className="font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.08em]"
            id="settled"
          >
            Settled
          </h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {settledPolls.map((poll) => (
              <PollCard key={poll.id} poll={poll} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function LinkBack() {
  return (
    <Link
      className="inline-flex min-h-11 items-center rounded-full border-[2.5px] border-cocoa bg-card px-5 py-2.5 font-body font-bold text-cocoa text-sm no-underline hover:bg-cream-deep"
      href="/"
    >
      Back to Tiebreak
    </Link>
  );
}
