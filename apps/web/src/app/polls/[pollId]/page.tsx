import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "../../../services";
import CreatorPoll from "./creator-poll";

export const metadata: Metadata = {
  title: "Your poll · Tiebreak",
  description: "See your poll's ballot and rule on suggestions.",
};

export default async function CreatorPollPage({
  params,
}: {
  params: Promise<{ pollId: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  const { pollId } = await params;
  return <CreatorPoll pollId={pollId} />;
}
