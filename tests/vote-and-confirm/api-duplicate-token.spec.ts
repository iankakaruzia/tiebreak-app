// spec: specs/04-vote-and-confirm.md § 6.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

// Helper: POST a plain JSON castVote to the tRPC endpoint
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
  test("Same token cast twice returns CONFLICT and keeps one vote", async ({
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
    const detroitId = poll.optionIds["Detroit-style"];
    const voterToken = `t1-unique-${poll.id}`;

    const votePayload = {
      pollId: poll.id,
      optionId: pepperoniId,
      voterName: "Dup",
      voterAvatar: { seed: "Ada", tint: "f8c9b9" },
      voterToken,
    };

    // POST twice with the same token
    const res1 = await castVoteDirect(request, baseURL, votePayload);
    const res2 = await castVoteDirect(request, baseURL, votePayload);

    // expect: First returns 200 with {pollId, voteId}
    expect(res1.status()).toBe(200);
    const body1 = await res1.json();
    // tRPC wraps the result: {result:{data:{pollId,voteId}}} or direct {pollId,voteId}
    const data1 = (body1 as Record<string, unknown>)?.result?.data ?? body1;
    expect(data1).toHaveProperty("pollId");
    expect(data1).toHaveProperty("voteId");

    // expect: Second returns 409 CONFLICT message 'Vote already cast'
    expect(res2.status()).toBe(409);
    const body2 = await res2.json();
    const errorMessage =
      body2?.error?.message ??
      (Array.isArray(body2) ? body2[0]?.error?.message : undefined);
    expect(errorMessage).toContain("Vote already cast");

    // expect: A different option with the same token also returns 409
    const votePayload2 = { ...votePayload, optionId: detroitId };
    const res3 = await castVoteDirect(request, baseURL, votePayload2);
    expect(res3.status()).toBe(409);
  });
});
