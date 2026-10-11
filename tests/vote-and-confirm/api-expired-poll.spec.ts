// spec: specs/04-vote-and-confirm.md § 6.4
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
  test("Cast on an expired-but-open poll is rejected", async ({
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    // 1. Fixture: seedPoll({state:'expired'}) (status open, deadline passed). POST a valid castVote.
    const poll = await seedPoll({
      title: "Expired pizza poll",
      creatorName: "Morgan",
      state: "expired",
      options: [
        { label: "Detroit-style", votes: 2 },
        { label: "Pepperoni", votes: 1 },
      ],
    });

    const optionId = poll.optionIds.Pepperoni;
    const res = await castVoteDirect(request, baseURL, {
      pollId: poll.id,
      optionId,
      voterName: "Expired Voter",
      voterAvatar: { seed: "Ada", tint: "cbe2d8" },
      voterToken: `expired-voter-${poll.id}`,
    });

    // expect: 409 CONFLICT 'Poll is closed'; no vote is recorded
    expect(res.status()).toBe(409);
    const body = await res.json();
    const errorMessage =
      body?.error?.message ??
      (Array.isArray(body) ? body[0]?.error?.message : undefined);
    expect(errorMessage).toContain("Poll is closed");
  });
});
