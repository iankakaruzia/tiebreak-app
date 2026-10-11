// spec: specs/07-close-and-reveal.md § 1.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("End voting", () => {
  test("Public link shows the reveal to everyone after End voting", async ({
    page,
    creator,
    seedPoll,
    browser,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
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
    await page.getByRole("button", { name: "End voting" }).click();
    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();

    const publicContext = await browser.newContext();
    try {
      const publicPage = await publicContext.newPage();
      await publicPage.goto(poll.votePath);

      await expect(publicPage.getByText(/voting closed/i)).toBeVisible();
      await expect(
        publicPage.getByRole("heading", { name: "It’s settled.", level: 1 }),
      ).toBeVisible();
      await expect(
        publicPage
          .getByRole("region", { name: "Winning option" })
          .getByRole("heading", { name: "Detroit-style" }),
      ).toBeVisible();

      await expect(
        publicPage.getByRole("button", { name: /cast my vote/i }),
      ).toHaveCount(0);
      await expect(
        publicPage.getByRole("button", { name: "Reopen voting" }),
      ).toHaveCount(0);

      await expect(
        publicPage.getByRole("button", { name: "Copy result" }),
      ).toBeVisible();
      await expect(
        publicPage.getByRole("button", { name: "Copy link" }),
      ).toBeVisible();
    } finally {
      await publicContext.close();
    }
  });
});
