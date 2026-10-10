// spec: specs/04-vote-and-confirm.md § 6.6
// seed: tests/seed.voter.spec.ts
// bug: B14

import { expect, test } from "../fixtures";

async function castVoteDirect(
  request: import("@playwright/test").APIRequestContext,
  baseURL: string,
  body: Record<string, unknown>,
) {
  return request.post(`${baseURL}/api/trpc/polls.castVote`, {
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}

test.describe("Known gaps", () => {
  test.fixme(// B14: Voter name has no length limit on cast — 500-character name is accepted
  "Voter name length is not capped on the server", async ({
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    // 1. Fixture: default open poll. POST castVote with voterName of 500 'x' characters.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    const longName = "x".repeat(500);
    const res = await castVoteDirect(request, baseURL, {
      pollId: poll.id,
      optionId: poll.optionIds.Pepperoni,
      voterName: longName,
      voterAvatar: { seed: "Ada", tint: "f8c9b9" },
      voterToken: `long-name-test-${poll.id}`,
    });

    // [KNOWN GAP] Spec/intent: names should be capped (60). Observed today: 200 and the 500-character name is stored.
    // When fixed, expect BAD_REQUEST
    expect(res.status()).toBe(400); // currently fails (returns 200)
  });
});
