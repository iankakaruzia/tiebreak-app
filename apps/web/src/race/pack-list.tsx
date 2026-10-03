import type { Race, RaceOption } from "@tiebreak-app/api/race";
import { useRef } from "react";

import { SuggesterFace, YourVote } from "./race-chips";
import { formatVotes, joinNames } from "./race-copy";
import type { RaceVariant } from "./tally";
import { useSettle } from "./use-settle";

export function PackList({
  race,
  variant,
}: {
  race: Race;
  variant: RaceVariant;
}) {
  const list = useRef<HTMLUListElement>(null);
  useSettle(list, race.pack.map((option) => option.id).join());
  if (race.pack.length === 0) return null;
  const creator = variant === "creator";

  return (
    <section
      aria-label="Other options"
      className={`rounded-[22px] border-[2.5px] border-cocoa bg-card ${creator ? "mt-5 px-6 py-1.5" : "mt-3.5 px-[18px] py-1"}`}
    >
      <ul ref={list} className="relative">
        {race.pack.map((option) => (
          <li
            key={option.id}
            data-settle={option.id}
            className={`border-cream-deep border-b-2 border-dashed last:border-b-0 ${creator ? "flex flex-wrap items-center gap-x-6 gap-y-3 py-[22px]" : "py-[18px]"}`}
          >
            {creator ? (
              <CreatorRow option={option} />
            ) : (
              <VoterRow option={option} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Bar({ option, className }: { option: RaceOption; className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden rounded-full bg-cream-deep ${className}`}
    >
      <div
        data-bar
        className="h-full rounded-full bg-teal transition-[width] duration-300 motion-reduce:transition-none"
        style={{ width: `${option.relativeToLeader * 100}%` }}
      />
    </div>
  );
}

function Notes({ option }: { option: RaceOption }) {
  return (
    <>
      {option.suggestedBy ? (
        <p className="mt-1.5 flex items-center gap-[7px] font-body font-medium text-cocoa-soft text-sm">
          <SuggesterFace
            suggestedBy={option.suggestedBy}
            className="size-5 border-[1.5px]"
          />
          Suggested by {option.suggestedBy.name}
        </p>
      ) : null}
      {option.tiedWith.length > 0 ? (
        <p className="mt-1.5 font-body font-bold text-cocoa-soft text-sm">
          Tied with {joinNames(option.tiedWith)}
        </p>
      ) : null}
    </>
  );
}

function CreatorRow({ option }: { option: RaceOption }) {
  return (
    <>
      <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
        <p className="text-pretty font-body font-extrabold text-[1.0625rem]">
          {option.label}
        </p>
        <Notes option={option} />
        {option.mine ? <YourVote className="mt-2.5" /> : null}
      </div>
      <Bar option={option} className="h-3 flex-1 sm:w-[200px] sm:flex-none" />
      <p className="w-[118px] flex-none text-right tabular-nums">
        <span className="font-display font-extrabold text-[1.3125rem]">
          {option.percent}%
        </span>{" "}
        <span className="font-body font-bold text-cocoa-soft text-sm">
          {formatVotes(option.votes)}
        </span>
      </p>
    </>
  );
}

function VoterRow({ option }: { option: RaceOption }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-pretty font-body font-extrabold leading-tight">
          {option.label}
        </p>
        <p className="flex-none font-display font-extrabold text-[1.125rem] tabular-nums">
          {option.percent}%
        </p>
      </div>
      <Notes option={option} />
      <div className="mt-2.5 flex items-center gap-3">
        <Bar option={option} className="h-[11px] flex-1" />
        <p className="flex-none font-body font-bold text-[0.8125rem] text-cocoa-soft tabular-nums">
          {formatVotes(option.votes)}
        </p>
      </div>
      {option.mine ? <YourVote className="mt-2.5" /> : null}
    </>
  );
}
