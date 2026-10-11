// spec: specs/04-vote-and-confirm.md § 6.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

async function castVoteDirect(
  request: import("@playwright/test").APIRequestContext,
  baseURL: string,
  body: {
    pollId: string;
    optionId: string;
    voterName: string;
    voterAvatar: { seed: string; tint: string };
    voterToken: string;
  },
) {
  return request.post(`${baseURL}/api/trpc/polls.castVote`, {
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}

test.describe("Server enforcement", () => {
  test("Two simultaneous requests with the same token produce exactly one vote", async ({
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    // 1. Fixture: default open poll.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    const pepperoniId = poll.optionIds.Pepperoni;
    const voterToken = `concurrent-token-${poll.id}`;

    const votePayload = {
      pollId: poll.id,
      optionId: pepperoniId,
      voterName: "Concurrent",
      voterAvatar: { seed: "Ada", tint: "f8c9b9" },
      voterToken,
    };

    // Fire two castVote POSTs simultaneously with the same token via Promise.all
    const [res1, res2] = await Promise.all([
      castVoteDirect(request, baseURL, votePayload),
      castVoteDirect(request, baseURL, votePayload),
    ]);

    const statuses = [res1.status(), res2.status()];

    // expect: Exactly one response is 200 and the other is 409 (either order), never two 200s
    expect(statuses).toContain(200);
    expect(statuses).toContain(409);
    expect(statuses.filter((s) => s === 200)).toHaveLength(1);

    // Verify the 409 error message
    const failedRes = res1.status() === 409 ? res1 : res2;
    const failedBody = await failedRes.json();
    const errorMessage =
      failedBody?.error?.message ??
      (Array.isArray(failedBody) ? failedBody[0]?.error?.message : undefined);
    // Can be 'Vote already cast' or 'The poll changed. Try again.'
    expect(errorMessage).toMatch(/Vote already cast|The poll changed/i);
  });
});
