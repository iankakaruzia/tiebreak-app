import type { Race } from "@tiebreak-app/api/race";

const CLOSE_MARGIN = 2;

export const formatVotes = (count: number) =>
  `${count} ${count === 1 ? "vote" : "votes"}`;

export function joinNames(names: string[]) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function leadLine({ lead, totalVoters }: Race) {
  if (lead.kind === "single") {
    return `${lead.option.votes} of ${formatVotes(totalVoters)} · ahead by ${lead.aheadBy}`;
  }
  if (lead.kind === "tied") {
    return `Tied at ${formatVotes(lead.votesEach)} each · ${lead.options[0]?.percent}% each of ${formatVotes(totalVoters)}`;
  }
  return "";
}

export function raceLine({ lead, totalVoters }: Race) {
  if (lead.kind === "none") return null;
  const count = `${formatVotes(totalVoters)} in`;
  if (lead.kind === "tied") return { count, mood: "it’s a dead heat" };
  return {
    count,
    mood:
      lead.aheadBy <= CLOSE_MARGIN
        ? "still anyone’s game"
        : `${lead.option.label} is pulling ahead`,
  };
}

export function summarize({ lead, totalVoters }: Race) {
  if (lead.kind === "none") return "No votes yet.";
  if (lead.kind === "tied") {
    return `${joinNames(lead.options.map((option) => option.label))} are tied for the lead at ${formatVotes(lead.votesEach)} each. ${formatVotes(totalVoters)} in.`;
  }
  return `${lead.option.label} leads with ${lead.option.votes} of ${formatVotes(totalVoters)}, ahead by ${lead.aheadBy}.`;
}
