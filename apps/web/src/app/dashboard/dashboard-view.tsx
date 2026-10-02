import type {
  DashboardPoll,
  DashboardViewModel,
} from "@tiebreak-app/api/dashboard";
import { Button, buttonVariants } from "@tiebreak-app/ui/components/button";
import { cn } from "@tiebreak-app/ui/lib/utils";
import Link from "next/link";
import type { ReactNode } from "react";

type DashboardViewProps = {
  data: DashboardViewModel;
  creatorName: string;
};

export default function DashboardView({
  data,
  creatorName,
}: DashboardViewProps) {
  if (data.open.length === 0 && data.settled.length === 0) {
    return <EmptyDashboard creatorName={creatorName} />;
  }

  return <PopulatedDashboard data={data} creatorName={creatorName} />;
}

function EmptyDashboard({ creatorName }: { creatorName: string }) {
  return (
    <>
      <SkipToContent />
      <main
        className="min-h-full bg-cream px-5 pt-10 pb-16 text-cocoa sm:px-8 sm:pt-14"
        id="main-content"
      >
        <div className="mx-auto grid w-full max-w-page items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:pt-3">
          <div>
            <p className="font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.08em]">
              {creatorName}&apos;s polls
            </p>
            <h1 className="mt-3 max-w-2xl font-display font-extrabold text-[clamp(3rem,6vw,4rem)] leading-[1.02] tracking-[-0.025em] [text-shadow:0.04em_0.04em_0_var(--color-butter)]">
              Call it for the crew.
            </h1>
            <p className="mt-5 max-w-xl font-body text-cocoa-soft text-lg leading-body">
              Ask a question, share one link, watch the votes land live. Nobody
              sees who backed what until you close it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-14 gap-3 px-8 text-lg",
                )}
                href="/polls/new"
              >
                <span aria-hidden="true" className="text-2xl leading-none">
                  +
                </span>
                New poll
              </Link>
              <p className="font-body text-cocoa-soft text-sm">
                Takes about a minute
              </p>
            </div>
            <ol className="mt-11 grid max-w-xl gap-4 border-cream-edge border-t-2 border-dashed pt-7">
              <Instruction number="1">
                Write the question and a few options
              </Instruction>
              <Instruction number="2">
                Send the link — no accounts, no app
              </Instruction>
              <Instruction number="3">
                Close it when you&apos;re ready and the board opens up
              </Instruction>
            </ol>
          </div>
          <EmptyIllustration />
        </div>
      </main>
    </>
  );
}

function Instruction({
  number,
  children,
}: {
  number: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3.5">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full border-[2.5px] border-cocoa bg-cream-bright font-display font-extrabold text-sm">
        {number}
      </span>
      <span className="pt-0.5 font-body text-base leading-normal">
        {children}
      </span>
    </li>
  );
}

function EmptyIllustration() {
  return (
    <div
      aria-hidden="true"
      className="relative hidden min-h-[26rem] items-center justify-center lg:flex"
      data-testid="empty-dashboard-illustration"
    >
      <div className="absolute h-[13.5rem] w-80 translate-x-[-14px] translate-y-[-26px] rotate-[-7deg] rounded-[22px] border-[2.5px] border-cream-edge bg-[#fdf7ea]" />
      <div className="absolute h-[13.5rem] w-80 translate-x-4 translate-y-1.5 rotate-[4deg] rounded-[22px] border-[2.5px] border-cream-edge bg-[#fdf7ea]" />
      <div className="relative w-[21rem] rotate-[-1.5deg] rounded-[22px] border-[2.5px] border-cocoa bg-card p-6">
        <div className="h-3.5 w-[58%] rounded-full bg-cream-deep" />
        <div className="mt-3 h-3.5 w-[38%] rounded-full bg-cream-deep" />
        <div className="mt-6 grid gap-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div className="flex items-center gap-3" key={index}>
              <span className="size-[22px] shrink-0 rounded-full border-[2.5px] border-cream-edge" />
              <span className="h-3 flex-1 rounded-full bg-cream-deep" />
            </div>
          ))}
        </div>
        <div className="mt-6 h-10 rounded-full border-[2.5px] border-cream-edge border-dashed" />
      </div>
    </div>
  );
}

function PopulatedDashboard({
  data,
  creatorName,
}: {
  data: DashboardViewModel;
  creatorName: string;
}) {
  const featured = data.featured;
  const remainingOpen = featured ? data.open.slice(1) : data.open;

  return (
    <>
      <SkipToContent />
      <main
        className="min-h-full bg-cream px-5 pt-8 pb-16 text-cocoa sm:px-8"
        id="main-content"
      >
        <div className="mx-auto w-full max-w-page">
          <div className="flex flex-wrap items-baseline justify-between gap-5">
            <h1 className="font-display font-extrabold text-[clamp(2.4rem,5vw,2.75rem)] leading-tight tracking-[-0.02em] [text-shadow:0.04em_0.04em_0_var(--color-butter)]">
              {creatorName}&apos;s polls
            </h1>
            <p className="font-body text-cocoa-soft text-sm tabular-nums">
              {data.counts.open} open · {data.counts.settled} settled
            </p>
          </div>

          {featured ? (
            <section aria-labelledby="needs-you" className="mt-6">
              <SectionLabel id="needs-you">Needs you</SectionLabel>
              <article className="mt-3 grid gap-7 rounded-[22px] border-[2.5px] border-cocoa bg-card p-6 sm:p-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5 font-display font-extrabold text-xs uppercase tracking-[0.06em]">
                    <StatusPill status="open" />
                    <span className="inline-flex min-h-7 items-center rounded-full border-2 border-cocoa bg-tangerine-deep px-3.5 text-cream-bright">
                      Closing soonest
                    </span>
                  </div>
                  <h2 className="mt-4 font-display font-extrabold text-2xl leading-tight tracking-[-0.015em]">
                    {featured.title}
                  </h2>
                  <PollMeta poll={featured} />
                </div>
                <div className="flex flex-col items-stretch gap-2.5">
                  <Link
                    className={cn(
                      buttonVariants(),
                      "min-h-12 whitespace-nowrap bg-cocoa text-cream shadow-press-cocoa hover:bg-cocoa",
                    )}
                    href={`/polls/${featured.id}`}
                  >
                    View live results
                  </Link>
                  <Button
                    disabled
                    variant="outline"
                    className="min-h-12 whitespace-nowrap"
                  >
                    Copy link
                  </Button>
                </div>
              </article>
            </section>
          ) : null}

          {remainingOpen.length > 0 ? (
            <PollSection label="Still open" polls={remainingOpen} />
          ) : null}
          {data.settled.length > 0 ? (
            <PollSection label="Settled" polls={data.settled} settled />
          ) : null}
          {data.settled.length === 0 ? (
            <span className="sr-only" id="settled">
              No settled polls
            </span>
          ) : null}
        </div>
      </main>
    </>
  );
}

function PollSection({
  label,
  polls,
  settled = false,
}: {
  label: string;
  polls: DashboardPoll[];
  settled?: boolean;
}) {
  const id = label.toLowerCase().replaceAll(" ", "-");

  return (
    <section aria-labelledby={id} className="mt-9">
      <SectionLabel id={id}>{label}</SectionLabel>
      <ul className="mt-3 grid gap-4 md:grid-cols-2">
        {polls.map((poll) => (
          <li key={poll.id}>
            <PollCard poll={poll} settled={settled} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PollCard({
  poll,
  settled,
}: {
  poll: DashboardPoll;
  settled: boolean;
}) {
  return (
    <article
      className={`flex min-h-40 flex-col gap-3.5 rounded-[22px] border-[2.5px] p-5 sm:p-6 ${
        settled ? "border-cocoa-faint bg-cream-deep" : "border-cocoa bg-card"
      }`}
    >
      <StatusPill status={settled ? "settled" : "open"} />
      <h3 className="font-display font-extrabold text-xl leading-tight">
        {settled ? (
          poll.title
        ) : (
          <Link
            className="underline-offset-4 hover:underline focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2"
            href={`/polls/${poll.id}`}
          >
            {poll.title}
          </Link>
        )}
      </h3>
      {settled ? (
        <>
          <p className="font-body font-bold text-cocoa text-sm">
            {poll.result}
          </p>
          <p className="font-body text-cocoa-soft text-sm tabular-nums">
            {poll.voteCount} {poll.voteCount === 1 ? "vote" : "votes"}
          </p>
        </>
      ) : (
        <PollMeta poll={poll} />
      )}
    </article>
  );
}

function PollMeta({ poll }: { poll: DashboardPoll }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-body font-bold text-cocoa-soft text-sm">
      <span className="tabular-nums">
        {poll.voteCount} {poll.voteCount === 1 ? "vote" : "votes"}
      </span>
      <span>{formatClosing(poll.closesAt)}</span>
      {poll.pendingSuggestionCount > 0 ? (
        <span className="rounded-full border-2 border-cocoa bg-butter px-3 py-1 text-cocoa">
          {poll.pendingSuggestionCount} suggestion
          {poll.pendingSuggestionCount === 1 ? "" : "s"} waiting
        </span>
      ) : null}
    </div>
  );
}

function StatusPill({ status }: { status: DashboardPoll["status"] }) {
  const settled = status === "settled";

  return (
    <span
      className={`inline-flex min-h-7 items-center gap-2 self-start rounded-full px-3.5 font-display font-extrabold text-xs uppercase tracking-[0.06em] ${
        settled ? "bg-cream-edge text-cocoa-mid" : "bg-teal-soft text-teal-deep"
      }`}
    >
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${settled ? "bg-cocoa-faint" : "bg-teal"}`}
      />
      {settled ? "Settled" : "Open"}
    </span>
  );
}

function SectionLabel({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2
      className="font-display font-extrabold text-cocoa-soft text-xs uppercase tracking-[0.08em]"
      id={id}
    >
      {children}
    </h2>
  );
}

function SkipToContent() {
  return (
    <a
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10 focus:rounded-full focus:bg-card focus:px-4 focus:py-3 focus:font-body focus:font-bold focus:text-cocoa"
      href="#main-content"
    >
      Skip to content
    </a>
  );
}

function formatClosing(dateValue: string) {
  const date = new Date(dateValue);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const closingDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const dayOffset = Math.round(
    (closingDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
  );
  const time = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

  if (dayOffset === 0) return `Closes today at ${time}`;
  if (dayOffset === 1) return `Closes tomorrow at ${time}`;

  return `Closes ${new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(date)} at ${time}`;
}
