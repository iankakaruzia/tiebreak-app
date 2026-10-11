// spec: specs/07-close-and-reveal.md § 6.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { callEndVoting, callReopenVoting, isoFuture } from "./helpers";

test.describe("Authorization", () => {
  test("Signed-out endVoting and reopenVoting are UNAUTHORIZED", async ({
    browser,
    creator,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const openPoll = await seedPoll({
      creatorId: creator.id,
      title: "Pizza night: what are we ordering?",
      options: [
        {
          label: "Detroit-style",
          votes: ["Priya", "Ada", "Kai"],
          suggestedBy: "Priya",
        },
        { label: "Pepperoni", votes: ["Noor", "Theo"] },
        { label: "Margherita", votes: ["Lena"] },
      ],
    });

    const settledPoll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    const anonContext = await browser.newContext();
    try {
      const anonRequest = anonContext.request;

      const endRes = await callEndVoting(anonRequest, baseURL, openPoll.id);
      expect(endRes.status()).toBe(401);

      const reopenRes = await callReopenVoting(
        anonRequest,
        baseURL,
        settledPoll.id,
        isoFuture(2 * 24 * 60 * 60_000),
      );
      expect(reopenRes.status()).toBe(401);
    } finally {
      await anonContext.close();
    }

    const verifyContext = await browser.newContext();
    try {
      const votePageRes = await verifyContext.request.get(
        `${baseURL}/api/trpc/polls.getVotePage?input=${encodeURIComponent(
          JSON.stringify({ pollId: openPoll.id, voterToken: "anon-verify" }),
        )}`,
      );
      const data = await votePageRes.json();
      const pollData = Array.isArray(data)
        ? data[0]?.result?.data?.poll
        : data?.result?.data?.poll;
      expect(pollData?.status).toBe("open");
    } finally {
      await verifyContext.close();
    }
  });
});
