// spec: specs/05-suggest-and-moderate.md § 5.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Pending card", () => {
  test("Background refresh does not steal focus or disable the buttons", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Tacos",
        "Ramen",
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const samCard = page.getByRole("region", { name: "Suggestion from Sam" });
    await expect(samCard).toBeVisible();

    const addItButton = samCard.getByRole("button", { name: "Add it" });
    await addItButton.focus();
    await expect(addItButton).toBeFocused();

    const twoRefreshes = new Promise<void>((resolve, reject) => {
      let count = 0;
      const timeout = setTimeout(
        () => reject(new Error("Expected two creator poll refreshes")),
        12_000,
      );
      page.on("response", (response) => {
        if (
          response.url().includes("/api/trpc/polls.getCreatorPoll") &&
          response.ok() &&
          ++count === 2
        ) {
          clearTimeout(timeout);
          resolve();
        }
      });
    });
    await twoRefreshes;

    await expect(addItButton).toBeFocused();

    await expect(addItButton).toBeEnabled();
    await expect(
      samCard.getByRole("button", { name: "Not this time" }),
    ).toBeEnabled();
  });
});
