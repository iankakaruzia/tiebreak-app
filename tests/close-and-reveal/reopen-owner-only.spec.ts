// spec: specs/07-close-and-reveal.md § 11.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Reopen", () => {
  test("Reopen voting button is owner-only", async ({
    page,
    browser,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      title: "Pizza night: what are we ordering?",
      options: [
        {
          label: "Detroit-style",
          votes: ["Priya", "Ada", "Kai"],
          suggestedBy: "Priya",
        },
        { label: "Pepperoni", votes: ["Noor", "Theo"] },
        { label: "Margherita", votes: ["Lena"] },
      ],
    });

    await page.goto(poll.creatorPath);
    await expect(
      page.getByRole("button", { name: "Reopen voting" }),
    ).toBeVisible();

    const publicContext = await browser.newContext();
    try {
      const publicPage = await publicContext.newPage();
      await publicPage.goto(poll.votePath);

      await expect(
        publicPage.getByRole("button", { name: "Copy result" }),
      ).toBeVisible();
      await expect(
        publicPage.getByRole("button", { name: "Copy link" }),
      ).toBeVisible();
      await expect(
        publicPage.getByRole("button", { name: "Reopen voting" }),
      ).toHaveCount(0);
    } finally {
      await publicContext.close();
    }
  });
});
