// spec: specs/05-suggest-and-moderate.md § 5.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Pending card", () => {
  test("Buttons are disabled but focusable while a ruling is in flight", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Detroit-style",
        "Pepperoni",
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
        {
          label: "Hawaiian",
          suggestedBy: "Riley",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const samCard = page.getByRole("region", { name: "Suggestion from Sam" });
    const rileyCard = page.getByRole("region", {
      name: "Suggestion from Riley",
    });
    await expect(samCard).toBeVisible();
    await expect(rileyCard).toBeVisible();

    let requestCount = 0;
    let releaseModeration: (() => void) | undefined;
    const moderationStarted = new Promise<void>((resolve) => {
      releaseModeration = resolve;
    });

    await page.route(
      "**/api/trpc/polls.moderateSuggestion**",
      async (route) => {
        requestCount++;
        await moderationStarted;
        await route.continue();
      },
    );

    const samAddIt = samCard.getByRole("button", { name: "Add it" });
    await samAddIt.click();

    await expect(
      samCard.getByRole("button", { name: "Add it" }),
    ).toBeDisabled();
    await expect(
      samCard.getByRole("button", { name: "Not this time" }),
    ).toBeDisabled();
    await expect(
      rileyCard.getByRole("button", { name: "Add it" }),
    ).toBeDisabled();
    await expect(
      rileyCard.getByRole("button", { name: "Not this time" }),
    ).toBeDisabled();

    await samAddIt.click({ force: true });

    const moderationResponse = page.waitForResponse(
      (response) =>
        response.url().includes("/api/trpc/polls.moderateSuggestion") &&
        response.request().method() === "POST",
    );
    releaseModeration?.();
    await moderationResponse;
    await page.unroute("**/api/trpc/polls.moderateSuggestion**");

    await expect(samCard).toHaveCount(0, { timeout: 10000 });

    expect(requestCount).toBe(1);

    await expect(rileyCard.getByRole("button", { name: "Add it" })).toBeEnabled(
      { timeout: 5000 },
    );
    await expect(
      rileyCard.getByRole("button", { name: "Not this time" }),
    ).toBeEnabled();
  });
});
