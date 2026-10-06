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

export type SettledVoter = {
  name: string;
  avatar: Avatar;
};

export type SettledOption = {
  id: string;
  label: string;
  votes: number;
  percent: number;
  suggestedBy: { name: string; avatar: Avatar } | null;
  voters: SettledVoter[];
  emptyLabel: string | null;
};

export type SettledResult =
  | {
      kind: "none";
      options: SettledOption[];
    }
  | {
      kind: "winner";
      option: SettledOption;
      aheadBy: number;
    }
  | {
      kind: "tie";
      options: SettledOption[];
      votesEach: number;
    };

export type SettledReveal = {
  title: string;
  shareUrl: string;
  creatorName: string;
  settledAt: string;
  totalVoters: number;
  options: SettledOption[];
  result: SettledResult;
  viewer: {
    backedOptionIds: string[];
    isLatecomer: boolean;
  };
  copyResult: string;
  copyLink: string;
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

export function buildSettledReveal(
  options: Option[],
  votes: Array<{
    optionId: string;
    voterToken: string;
    voterName: string;
    voterAvatar: Avatar;
  }>,
  myToken: string | undefined,
  poll: {
    title: string;
    shareUrl: string;
    creatorName: string;
    closesAt: Date;
    settledAt: Date | null;
  },
): SettledReveal {
  const ballot = options
    .filter(isOnBallot)
    .toSorted((left, right) => left.displayOrder - right.displayOrder);
  const votersByOption = new Map<string, Map<string, SettledVoter>>();

  for (const option of ballot) {
    votersByOption.set(option.id, new Map());
  }
  for (const vote of votes) {
    const voters = votersByOption.get(vote.optionId);
    if (voters && !voters.has(vote.voterToken)) {
      voters.set(vote.voterToken, {
        name: vote.voterToken === myToken ? "You" : vote.voterName,
        avatar: vote.voterAvatar,
      });
    }
  }

  const totalVoters = new Set(
    votes
      .filter((vote) => votersByOption.has(vote.optionId))
      .map((vote) => vote.voterToken),
  ).size;
  const settledOptions = ballot.map((option): SettledOption => {
    const voters = [...(votersByOption.get(option.id)?.values() ?? [])];
    return {
      id: option.id,
      label: option.label,
      votes: voters.length,
      percent: totalVoters
        ? Math.round((voters.length / totalVoters) * 100)
        : 0,
      suggestedBy:
        option.suggestedByName && option.suggestedByAvatar
          ? { name: option.suggestedByName, avatar: option.suggestedByAvatar }
          : null,
      voters,
      emptyLabel: voters.length ? null : "Nobody took this one",
    };
  });
  const top = Math.max(0, ...settledOptions.map((option) => option.votes));
  const leaders = settledOptions.filter((option) => option.votes === top);
  const result: SettledResult =
    top === 0
      ? { kind: "none", options: settledOptions }
      : leaders.length === 1 && leaders[0]
        ? {
            kind: "winner",
            option: leaders[0],
            aheadBy:
              top -
              Math.max(
                ...settledOptions
                  .filter((option) => option.id !== leaders[0]?.id)
                  .map((option) => option.votes),
                0,
              ),
          }
        : { kind: "tie", options: leaders, votesEach: top };

  const optionNames = (values: SettledOption[]) =>
    values.length === 2
      ? `${values[0]?.label} and ${values[1]?.label}`
      : values.map((value) => value.label).join(", ");
  const copyResult =
    result.kind === "winner"
      ? `${poll.title} → ${result.option.label} wins with ${result.option.votes} of ${totalVoters} votes. ${poll.shareUrl}`
      : result.kind === "tie"
        ? `${poll.title} → Tied at ${result.votesEach} votes each: ${optionNames(result.options)}, out of ${totalVoters} votes. ${poll.shareUrl}`
        : `${poll.title} → No votes were cast. ${poll.shareUrl}`;

  return {
    ...poll,
    settledAt: (poll.settledAt ?? poll.closesAt).toISOString(),
    totalVoters,
    options: settledOptions,
    result,
    viewer: {
      backedOptionIds: myToken
        ? [
            ...new Set(
              votes
                .filter(
                  (vote) =>
                    vote.voterToken === myToken &&
                    votersByOption.has(vote.optionId),
                )
                .map((vote) => vote.optionId),
            ),
          ]
        : [],
      isLatecomer:
        Boolean(myToken) && !votes.some((vote) => vote.voterToken === myToken),
    },
    copyResult,
    copyLink: poll.shareUrl,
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
