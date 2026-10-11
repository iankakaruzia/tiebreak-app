// spec: specs/05-suggest-and-moderate.md § 8.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Server state machine and authorization", () => {
  test("Approve is refused on a closed poll but decline is allowed", async ({
    page,
    creator,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [
        "Tacos",
        {
          label: "Pho",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
        {
          label: "Nachos",
          suggestedBy: "Kai",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const phoId = poll.optionIds.Pho;
    const nachosId = poll.optionIds.Nachos;

    const resApprove = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: phoId, action: "approve" },
      },
    );
    expect(resApprove.status()).toBe(409);
    const bodyApprove = await resApprove.json();
    const msgApprove =
      bodyApprove?.error?.message ??
      (Array.isArray(bodyApprove) ? bodyApprove[0]?.error?.message : undefined);
    const codeApprove =
      bodyApprove?.error?.data?.code ??
      (Array.isArray(bodyApprove)
        ? bodyApprove[0]?.error?.data?.code
        : undefined);
    expect(codeApprove).toBe("CONFLICT");
    expect(msgApprove).toContain("Voting has closed.");

    const resDecline = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: nachosId, action: "decline" },
      },
    );
    expect(resDecline.status()).toBe(200);
    const bodyDecline = await resDecline.json();
    const statusDecline =
      bodyDecline?.result?.data?.suggestionStatus ??
      (Array.isArray(bodyDecline)
        ? bodyDecline[0]?.result?.data?.suggestionStatus
        : undefined);
    expect(statusDecline).toBe("declined");
  });
});
