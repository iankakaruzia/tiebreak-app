// spec: specs/07-close-and-reveal.md § 13.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Motion and responsive", () => {
  test("Reading order and result conveyed in text", async ({
    page,
    browser,
    seedPoll,
  }) => {
    const winnerPoll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada", "Kai"] },
        { label: "Ramen", votes: ["Noor", "Theo"] },
      ],
    });

    const tiePoll = await seedPoll({
      state: "settled",
      options: [
        { label: "Cats", votes: ["Ann"] },
        { label: "Dogs", votes: ["Bob"] },
      ],
    });

    await page.goto(winnerPoll.votePath);
    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    await expect(page.getByText("✓ Winner")).toBeVisible();

    await expect(
      page.locator("[aria-hidden=true]").filter({ hasText: "✓" }),
    ).toHaveCount(1);

    const tieContext = await browser.newContext();
    try {
      const tiePage = await tieContext.newPage();
      await tiePage.goto(tiePoll.votePath);
      await expect(
        tiePage.getByRole("heading", {
          name: "Tied at 1 votes each.",
          level: 1,
        }),
      ).toBeVisible();
      await expect(tiePage.getByRole("heading", { level: 1 })).toHaveCount(1);

      await expect(tiePage.getByText("Tied").first()).toBeVisible();

      await expect(tiePage.getByText("✓ Winner")).toHaveCount(0);
    } finally {
      await tieContext.close();
    }
  });
});
