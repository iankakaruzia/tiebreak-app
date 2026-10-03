import sampleData from "../../../data/sample-polls.json";

import type { NewOption, NewPoll, NewVote } from "./schema/polls";

const fixtureNow = new Date("2026-09-17T15:00:00Z");
const fixturePizzaClose = new Date("2026-09-17T18:00:00Z");

type SampleAvatar = {
  seed: string;
  tint: string;
};

type SampleOption = {
  id: string;
  label: string;
  source: "creator" | "suggestion";
  suggestionStatus?: "pending" | "approved" | "declined";
  suggestedBy?: {
    name: string;
    avatar: SampleAvatar;
  };
};

type SampleVote = {
  optionId: string;
  voter: {
    name: string;
    avatar: SampleAvatar;
  };
  voterToken: string;
  castAt: string;
};

type SamplePoll = {
  id: string;
  title: string;
  type: "single" | "multi";
  maxChoices: number;
  suggestionsEnabled: boolean;
  status: "open" | "settled";
  createdAt: string;
  closesAt: string;
  settledAt: string | null;
  shareUrl: string;
  options: SampleOption[];
  votes: SampleVote[];
};

const fixture = sampleData as {
  creator: {
    name: string;
    avatar: SampleAvatar;
  };
  polls: SamplePoll[];
};

export type SeedRows = {
  polls: NewPoll[];
  options: NewOption[];
  votes: NewVote[];
};

/** Convert the checked-in fixture into timestamp-shifted database rows. */
export function buildSeedRows(
  now?: Date,
  creatorId: string | null = null,
): SeedRows {
  const seedNow = now ?? new Date();
  let shift = seedNow.getTime() - fixtureNow.getTime();

  if (!now) {
    const targetPizzaClose = new Date(seedNow);
    targetPizzaClose.setUTCHours(23, 59, 0, 0);
    if (targetPizzaClose <= seedNow) {
      targetPizzaClose.setUTCDate(targetPizzaClose.getUTCDate() + 1);
    }
    shift = targetPizzaClose.getTime() - fixturePizzaClose.getTime();
  }
  const shiftedDate = (value: string) =>
    new Date(new Date(value).getTime() + shift);
  const shiftedNullable = (value: string | null) =>
    value === null ? null : shiftedDate(value);

  const polls: NewPoll[] = [];
  const options: NewOption[] = [];
  const votes: NewVote[] = [];

  for (const poll of fixture.polls) {
    polls.push({
      id: poll.id,
      creatorId,
      creatorName: fixture.creator.name,
      creatorAvatar: { ...fixture.creator.avatar },
      title: poll.title,
      type: poll.type,
      maxChoices: poll.maxChoices,
      suggestionsEnabled: poll.suggestionsEnabled,
      status: poll.status,
      createdAt: shiftedDate(poll.createdAt),
      closesAt: shiftedDate(poll.closesAt),
      settledAt: shiftedNullable(poll.settledAt),
      shareUrl: poll.shareUrl,
    });

    for (const [displayOrder, option] of poll.options.entries()) {
      options.push({
        id: option.id,
        pollId: poll.id,
        label: option.label,
        source: option.source,
        displayOrder,
        suggestionStatus: option.suggestionStatus ?? null,
        suggestedByName: option.suggestedBy?.name ?? null,
        suggestedByAvatar: option.suggestedBy
          ? { ...option.suggestedBy.avatar }
          : null,
      });
    }

    for (const [voteIndex, vote] of poll.votes.entries()) {
      const option = poll.options.find((item) => item.id === vote.optionId);
      if (option?.suggestionStatus === "pending") {
        continue;
      }

      votes.push({
        id: `${poll.id}-vote-${voteIndex + 1}`,
        pollId: poll.id,
        optionId: vote.optionId,
        voterName: vote.voter.name,
        voterAvatar: { ...vote.voter.avatar },
        voterToken: vote.voterToken,
        castAt: shiftedDate(vote.castAt),
      });
    }
  }

  return { polls, options, votes };
}
