import type { SeededPoll } from "../fixtures";

export function getVoterToken(poll: SeededPoll, index: number): string {
  const voter = poll.voters[index];
  if (!voter) {
    throw new Error(`Expected seeded voter at index ${index}`);
  }
  return voter.token;
}
