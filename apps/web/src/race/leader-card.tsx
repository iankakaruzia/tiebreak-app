import type { Race, RaceOption } from "@tiebreak-app/api/race";

import { SuggesterFace, YourVote } from "./race-chips";
import { leadLine } from "./race-copy";
import { type RaceVariant, Tally } from "./tally";

const LABELS = {
  single: "In the lead",
  tied: "Tied for the lead",
  none: "No votes yet",
} as const;

export function LeaderCard({
  race,
  variant,
}: {
  race: Race;
  variant: RaceVariant;
}) {
  const { lead } = race;
  const creator = variant === "creator";
  const leaders =
    lead.kind === "single"
      ? [lead.option]
      : lead.kind === "tied"
        ? lead.options
        : [];
  const [count, margin] = leadLine(race).split(" · ");

  return (
    <section
      aria-label="Leading option"
      className={`relative overflow-hidden rounded-[22px] border-[2.5px] border-cocoa bg-tangerine text-cream-bright ${creator ? "p-6" : "p-[18px]"}`}
    >
      {creator ? (
        <div className="absolute top-0 right-0 size-32 overflow-hidden">
          <p className="absolute top-[27px] right-[-34px] w-[190px] rotate-45 border-cocoa border-y-[2.5px] bg-butter py-1.5 text-center font-display font-extrabold text-[0.8125rem] text-cocoa uppercase tracking-[0.06em]">
            {LABELS[lead.kind]}
          </p>
        </div>
      ) : (
        <p className="mb-3 inline-flex items-center rounded-full border-2 border-cocoa bg-butter px-3 py-1 font-display font-extrabold text-[0.75rem] text-cocoa uppercase tracking-[0.06em]">
          {LABELS[lead.kind]}
        </p>
      )}

      {lead.kind === "none" ? (
        <>
          <h2
            className={`font-display font-extrabold leading-[1.15] ${creator ? "max-w-[78%] text-[1.875rem]" : "text-[1.5rem]"}`}
          >
            Nobody has voted yet
          </h2>
          <p className="mt-3 font-body font-bold text-[0.9375rem]">
            Share the link to get the race going.
          </p>
        </>
      ) : (
        <>
          {/* Tall enough that the stats row clears the corner ribbon. */}
          <div
            className={`grid content-start gap-3 ${creator ? "min-h-[83px]" : ""}`}
          >
            {leaders.map((option) => (
              <Leader key={option.id} option={option} creator={creator} />
            ))}
          </div>
          <div
            className={`flex flex-wrap items-end justify-between ${creator ? "mt-5 gap-5" : "mt-4 gap-3"}`}
          >
            <p
              className={`font-black font-display tabular-nums leading-[0.9] ${creator ? "text-[3.625rem]" : "text-[2.75rem]"}`}
            >
              {leaders[0]?.percent}
              <span
                className={`align-top font-extrabold leading-none ${creator ? "text-[1.3125rem]" : "text-[1.125rem]"}`}
              >
                %
              </span>
            </p>
            <p
              className={`font-body font-bold tabular-nums ${creator ? "mb-1.5 rounded-full bg-scrim-on-tangerine px-4 py-2 text-sm" : "mb-1 text-right text-[0.8125rem] leading-[1.45]"}`}
            >
              <strong className="font-extrabold">{count}</strong>
              {margin ? (
                creator ? (
                  ` · ${margin}`
                ) : (
                  <>
                    <span className="sr-only"> · </span>
                    <br />
                    {margin}
                  </>
                )
              ) : null}
            </p>
          </div>
        </>
      )}
      <Tally race={race} variant={variant} />
    </section>
  );
}

function Leader({ option, creator }: { option: RaceOption; creator: boolean }) {
  return (
    <div>
      <h2
        className={`text-pretty font-display font-extrabold ${creator ? "max-w-[78%] text-[1.875rem] leading-[1.15]" : "text-[1.5rem] leading-[1.14]"}`}
      >
        {option.label}
      </h2>
      {option.suggestedBy || option.mine ? (
        <div
          className={`flex flex-wrap items-center gap-2 ${creator ? "mt-3.5" : "mt-2.5"}`}
        >
          {option.suggestedBy ? (
            <p
              className={`inline-flex items-center gap-2 rounded-full bg-scrim-on-tangerine font-body font-bold ${creator ? "py-[5px] pr-3.5 pl-1.5 text-sm" : "py-1 pr-3 pl-[5px] text-[0.8125rem]"}`}
            >
              <SuggesterFace
                suggestedBy={option.suggestedBy}
                className={`border-[1.8px] ${creator ? "size-6" : "size-[22px]"}`}
              />
              Suggested by {option.suggestedBy.name}
            </p>
          ) : null}
          {option.mine ? <YourVote /> : null}
        </div>
      ) : null}
    </div>
  );
}
