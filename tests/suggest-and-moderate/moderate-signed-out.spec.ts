// spec: specs/05-suggest-and-moderate.md § 8.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Server state machine and authorization", () => {
  test("Signed-out moderation is unauthorized", async ({
    page,
    creator,
    seedPoll,
    browser,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Tacos",
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    const saladsId = poll.optionIds["Just order salads"];

    const freshContext = await browser.newContext();
    const freshRequest = freshContext.request;

    const resUnauth = await freshRequest.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: saladsId, action: "approve" },
      },
    );

    expect(resUnauth.status()).toBe(401);

    await freshContext.close();

    await page.goto(poll.creatorPath);
    await expect(
      page.getByRole("region", { name: "Suggestion from Sam" }),
    ).toBeVisible();
  });
});
