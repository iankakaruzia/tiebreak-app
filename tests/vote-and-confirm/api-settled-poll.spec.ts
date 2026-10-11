// spec: specs/04-vote-and-confirm.md § 6.3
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
  test("Cast on a settled poll is rejected", async ({
    page,
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    // 1. Fixture: seedPoll({state:'settled'}). POST a valid castVote.
    const poll = await seedPoll({
      title: "Settled pizza poll",
      creatorName: "Morgan",
      state: "settled",
      options: [
        { label: "Detroit-style", votes: 2 },
        { label: "Pepperoni", votes: 1 },
      ],
    });

    const optionId = poll.optionIds.Pepperoni;
    const res = await castVoteDirect(request, baseURL, {
      pollId: poll.id,
      optionId,
      voterName: "Late Voter",
      voterAvatar: { seed: "Ada", tint: "cbe2d8" },
      voterToken: `late-voter-${poll.id}`,
    });

    // expect: 409 CONFLICT 'Poll is closed'; no vote is recorded
    expect(res.status()).toBe(409);
    const body = await res.json();
    const errorMessage =
      body?.error?.message ??
      (Array.isArray(body) ? body[0]?.error?.message : undefined);
    expect(errorMessage).toContain("Poll is closed");

    // 2. Open votePath as a fresh voter.
    await page.goto(poll.votePath);

    // expect: No ballot; settled/closed view is shown instead (no cast button, no radios)
    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toHaveCount(0);
    // The option radios from the ballot should not be present
    // (faces/colour radios may still be present on the page but should not be the ballot)
    const pickOne = page.getByRole("group", { name: "Pick one" });
    await expect(pickOne).toHaveCount(0);
  });
});
