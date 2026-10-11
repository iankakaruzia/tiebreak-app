// spec: specs/05-suggest-and-moderate.md § 8.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Server state machine and authorization", () => {
  test("Another creator cannot moderate or view the poll", async ({
    page,
    creator,
    otherCreator,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";
    void creator;

    const poll = await seedPoll({
      creatorId: otherCreator.id,
      options: [
        "Tacos",
        {
          label: "Pho",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    const phoId = poll.optionIds.Pho;

    const resApprove = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: phoId, action: "approve" },
      },
    );
    expect(resApprove.status()).toBe(404);
    const bodyApprove = await resApprove.json();
    const codeApprove =
      bodyApprove?.error?.data?.code ??
      (Array.isArray(bodyApprove)
        ? bodyApprove[0]?.error?.data?.code
        : undefined);
    expect(codeApprove).toBe("NOT_FOUND");

    await page.goto(poll.creatorPath);

    await expect(
      page.getByRole("heading", { name: /this poll is missing/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/it may belong to another account/i),
    ).toBeVisible();

    await expect(
      page.getByRole("region", { name: /suggestion from/i }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add it" })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Not this time" }),
    ).toHaveCount(0);
  });
});
