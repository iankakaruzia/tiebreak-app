// spec: specs/04-vote-and-confirm.md § 6.5
// seed: tests/seed.voter.spec.ts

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

test.describe("Server enforcement", () => {
  test("Unknown poll, foreign option, pending suggestion and empty name are rejected", async ({
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    // Fixture: two polls A and B, plus A with a pending suggestion 'Hawaiian'.
    const pollA = await seedPoll({
      title: "Poll A",
      creatorName: "Morgan",
      options: [
        { label: "Option A1", votes: 1 },
        { label: "Option A2", votes: 1 },
        {
          label: "Hawaiian",
          suggestedBy: "Kai",
          suggestionStatus: "pending",
        },
      ],
    });

    const pollB = await seedPoll({
      title: "Poll B",
      creatorName: "Morgan",
      options: [
        { label: "Option B1", votes: 1 },
        { label: "Option B2", votes: 1 },
      ],
    });

    const validAvatar = { seed: "Ada", tint: "f8c9b9" };
    const tokenBase = `inv-test-${pollA.id}`;

    // 1. POST castVote with pollId 'nope'.
    const res1 = await castVoteDirect(request, baseURL, {
      pollId: "nope",
      optionId: pollA.optionIds["Option A1"],
      voterName: "Tester",
      voterAvatar: validAvatar,
      voterToken: `${tokenBase}-1`,
    });

    // expect: 404 NOT_FOUND 'Poll not found'
    expect(res1.status()).toBe(404);
    const body1 = await res1.json();
    const msg1 =
      body1?.error?.message ??
      (Array.isArray(body1) ? body1[0]?.error?.message : undefined);
    expect(msg1).toContain("Poll not found");

    // 2. POST to A using B's optionId
    const res2 = await castVoteDirect(request, baseURL, {
      pollId: pollA.id,
      optionId: pollB.optionIds["Option B1"],
      voterName: "Tester",
      voterAvatar: validAvatar,
      voterToken: `${tokenBase}-2`,
    });

    // expect: 400 BAD_REQUEST 'Option is not available for voting'
    expect(res2.status()).toBe(400);
    const body2 = await res2.json();
    const msg2 =
      body2?.error?.message ??
      (Array.isArray(body2) ? body2[0]?.error?.message : undefined);
    expect(msg2).toContain("Option is not available for voting");

    // Using Hawaiian's (pending) optionId
    const res3 = await castVoteDirect(request, baseURL, {
      pollId: pollA.id,
      optionId: pollA.optionIds.Hawaiian,
      voterName: "Tester",
      voterAvatar: validAvatar,
      voterToken: `${tokenBase}-3`,
    });

    // expect: 400 BAD_REQUEST 'Option is not available for voting'
    expect(res3.status()).toBe(400);
    const body3 = await res3.json();
    const msg3 =
      body3?.error?.message ??
      (Array.isArray(body3) ? body3[0]?.error?.message : undefined);
    expect(msg3).toContain("Option is not available for voting");

    // Using optionId 'not-an-option'
    const res4 = await castVoteDirect(request, baseURL, {
      pollId: pollA.id,
      optionId: "not-an-option",
      voterName: "Tester",
      voterAvatar: validAvatar,
      voterToken: `${tokenBase}-4`,
    });

    // expect: 400 BAD_REQUEST 'Option is not available for voting'
    expect(res4.status()).toBe(400);
    const body4 = await res4.json();
    const msg4 =
      body4?.error?.message ??
      (Array.isArray(body4) ? body4[0]?.error?.message : undefined);
    expect(msg4).toContain("Option is not available for voting");

    // 3. POST with voterName '' (empty string)
    const res5 = await castVoteDirect(request, baseURL, {
      pollId: pollA.id,
      optionId: pollA.optionIds["Option A1"],
      voterName: "",
      voterAvatar: validAvatar,
      voterToken: `${tokenBase}-5`,
    });

    // expect: 400 with a validation message (voterName too_small)
    expect(res5.status()).toBe(400);
    const body5 = await res5.json();
    const msg5 =
      body5?.error?.message ??
      (Array.isArray(body5) ? body5[0]?.error?.message : undefined);
    expect(msg5).toMatch(/too_small|too small|name|validation/i);

    // POST with voterName '   ' (whitespace only)
    const res6 = await castVoteDirect(request, baseURL, {
      pollId: pollA.id,
      optionId: pollA.optionIds["Option A1"],
      voterName: "   ",
      voterAvatar: validAvatar,
      voterToken: `${tokenBase}-6`,
    });

    expect(res6.status()).toBe(400);
    const body6 = await res6.json();
    const msg6 =
      body6?.error?.message ??
      (Array.isArray(body6) ? body6[0]?.error?.message : undefined);
    expect(msg6).toMatch(/too_small|too small|name|validation/i);

    // POST with empty voterToken
    const res7 = await castVoteDirect(request, baseURL, {
      pollId: pollA.id,
      optionId: pollA.optionIds["Option A1"],
      voterName: "Tester",
      voterAvatar: validAvatar,
      voterToken: "",
    });

    expect(res7.status()).toBe(400);
    const body7 = await res7.json();
    const msg7 =
      body7?.error?.message ??
      (Array.isArray(body7) ? body7[0]?.error?.message : undefined);
    expect(msg7).toMatch(/too_small|too small|token|validation/i);
  });
});
