import type { Avatar, Option } from "@tiebreak-app/db/schema/polls";

export const TICK_LIMIT = 20;

export type RaceOption = {
  id: string;
  label: string;
  votes: number;
  percent: number;
  relativeToLeader: number;
  suggestedBy: { name: string; avatar: Avatar } | null;
  tiedWith: string[];
  mine: boolean;
};

export type RaceLead =
  | { kind: "none" }
  | { kind: "single"; option: RaceOption; aheadBy: number; backers: number }
  | {
      kind: "tied";
      options: RaceOption[];
      votesEach: number;
      backers: number;
    };

export type Race = {
  totalVoters: number;
  tally: "ticks" | "meter";
  lead: RaceLead;
  pack: RaceOption[];
};

export type RaceVote = { optionId: string; voterToken: string };

export const isOnBallot = (
  option: Pick<Option, "source" | "suggestionStatus">,
) => option.source === "creator" || option.suggestionStatus === "approved";

export function buildRace(
  options: Option[],
  votes: RaceVote[],
  myToken?: string,
): Race {
  const ballot = options
    .filter(isOnBallot)
    .toSorted((left, right) => left.displayOrder - right.displayOrder);
  const backersOf = new Map(
    ballot.map((option) => [option.id, new Set<string>()]),
  );
  for (const vote of votes) backersOf.get(vote.optionId)?.add(vote.voterToken);

  const totalVoters = new Set(
    votes
      .filter((vote) => backersOf.has(vote.optionId))
      .map((vote) => vote.voterToken),
  ).size;
  const count = (id: string) => backersOf.get(id)?.size ?? 0;
  const top = Math.max(0, ...ballot.map((option) => count(option.id)));

  const standings = ballot
    .map(
      (option): RaceOption => ({
        id: option.id,
        label: option.label,
        votes: count(option.id),
        percent: totalVoters
          ? Math.round((count(option.id) / totalVoters) * 100)
          : 0,
        relativeToLeader: top ? count(option.id) / top : 0,
        suggestedBy:
          option.suggestedByName && option.suggestedByAvatar
            ? { name: option.suggestedByName, avatar: option.suggestedByAvatar }
            : null,
        tiedWith: [],
        mine: myToken
          ? (backersOf.get(option.id)?.has(myToken) ?? false)
          : false,
      }),
    )
    // Stable, so equal counts keep display order and no tie is broken by sort.
    .toSorted((left, right) => right.votes - left.votes);

  const tally = totalVoters > TICK_LIMIT ? "meter" : "ticks";
  if (top === 0) {
    return { totalVoters, tally, lead: { kind: "none" }, pack: standings };
  }

  const leaders = standings.filter((option) => option.votes === top);
  const pack = standings
    .filter((option) => option.votes < top)
    .map((option, _index, rows) => ({
      ...option,
      tiedWith: option.votes
        ? rows
            .filter(
              (other) => other.id !== option.id && other.votes === option.votes,
            )
            .map((other) => other.label)
        : [],
    }));
  const backers = new Set(
    leaders.flatMap((option) => [...(backersOf.get(option.id) ?? [])]),
  ).size;
  const [first] = leaders;

  return {
    totalVoters,
    tally,
    pack,
    lead:
      leaders.length === 1 && first
        ? {
            kind: "single",
            option: first,
            aheadBy: top - (pack[0]?.votes ?? 0),
            backers,
          }
        : { kind: "tied", options: leaders, votesEach: top, backers },
  };
}

export type Crew = {
  count: number;
  recent: Avatar[];
  lastCastAt: string | null;
};

export function buildCrew(
  votes: { voterToken: string; voterAvatar: Avatar; castAt: Date }[],
): Crew {
  const newest = new Map<string, { voterAvatar: Avatar; castAt: Date }>();
  for (const vote of votes) {
    const seen = newest.get(vote.voterToken);
    if (!seen || vote.castAt > seen.castAt) newest.set(vote.voterToken, vote);
  }
  const ordered = [...newest.values()].toSorted(
    (left, right) => right.castAt.getTime() - left.castAt.getTime(),
  );

  return {
    count: ordered.length,
    recent: ordered.slice(0, 4).map((vote) => vote.voterAvatar),
    lastCastAt: ordered[0]?.castAt.toISOString() ?? null,
  };
}
