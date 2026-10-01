import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "../../../services";
import CreatePoll from "./create-poll";

export const metadata: Metadata = {
  title: "New poll · Tiebreak",
  description: "Create a group decision poll for your crew.",
};

export default async function NewPollPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return <CreatePoll />;
}
