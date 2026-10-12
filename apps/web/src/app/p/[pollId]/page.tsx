import type { Metadata } from "next";

import VotePage from "./vote-page";

export const metadata: Metadata = {
  title: "Cast your vote · Tiebreak",
  description: "Cast one final vote with your crew on Tiebreak.",
};

export default async function PollVotePage({
  params,
}: {
  params: Promise<{ pollId: string }>;
}) {
  const { pollId } = await params;

  return <VotePage pollId={pollId} />;
}
