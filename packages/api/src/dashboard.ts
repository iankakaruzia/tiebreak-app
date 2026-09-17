import type { Option, Poll, Vote } from "@tiebreak-app/db/schema/polls";

export type DashboardPollRow = Poll & {
  options: Option[];
  votes: Vote[];
};

export type DashboardPoll = {
  id: string;
  title: string;
  status: Poll["status"];
  closesAt: string;
  settledAt: string | null;
  shareUrl: string;
  voteCount: number;
  pendingSuggestionCount: number;
  result: string | null;
};

export type DashboardViewModel = {
  open: DashboardPoll[];
  settled: DashboardPoll[];
  featured: DashboardPoll | null;
  counts: {
    open: number;
    settled: number;
  };
};

export function buildDashboardViewModel(
  rows: DashboardPollRow[],
): DashboardViewModel {
  const polls = rows.map(toDashboardPoll);
  const open = polls
    .filter((poll) => poll.status === "open")
    .sort(
      (left, right) =>
        new Date(left.closesAt).getTime() - new Date(right.closesAt).getTime(),
    );
  const settled = polls.filter((poll) => poll.status === "settled");

  return {
    open,
    settled,
    featured: open[0] ?? null,
    counts: {
      open: open.length,
      settled: settled.length,
    },
  };
}

function toDashboardPoll(row: DashboardPollRow): DashboardPoll {
  const pendingOptionIds = new Set(
    row.options
      .filter((option) => option.suggestionStatus === "pending")
      .map((option) => option.id),
  );
  const eligibleVotes = row.votes.filter(
    (vote) => !pendingOptionIds.has(vote.optionId),
  );
  const counts = new Map<string, number>();

  for (const vote of eligibleVotes) {
    counts.set(vote.optionId, (counts.get(vote.optionId) ?? 0) + 1);
  }

  return {
    id: row.id,
    title: row.title,
    status: row.status,
    closesAt: row.closesAt.toISOString(),
    settledAt: row.settledAt?.toISOString() ?? null,
    shareUrl: row.shareUrl,
    voteCount: eligibleVotes.length,
    pendingSuggestionCount: row.options.filter(
      (option) =>
        option.source === "suggestion" && option.suggestionStatus === "pending",
    ).length,
    result: row.status === "settled" ? getResult(row.options, counts) : null,
  };
}

function getResult(options: Option[], counts: Map<string, number>): string {
  const ranked = options
    .filter((option) => option.suggestionStatus !== "pending")
    .map((option) => ({
      label: option.label,
      votes: counts.get(option.id) ?? 0,
    }))
    .sort((left, right) => right.votes - left.votes);
  const winner = ranked[0];

  if (!winner || winner.votes === 0) {
    return "No votes yet";
  }

  if (ranked[1]?.votes === winner.votes) {
    return "Tied";
  }

  return `${winner.label} won`;
}
