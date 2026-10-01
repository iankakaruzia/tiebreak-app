import type { Metadata } from "next";

import VotePage from "./vote-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pollId: string }>;
}): Promise<Metadata> {
  const { pollId } = await params;

  return {
    title: `Cast your vote · ${pollId} · Tiebreak`,
    description: "Cast one final vote with your crew on Tiebreak.",
  };
}

export default async function PollVotePage({
  params,
}: {
  params: Promise<{ pollId: string }>;
}) {
  const { pollId } = await params;

  return <VotePage pollId={pollId} />;
}
