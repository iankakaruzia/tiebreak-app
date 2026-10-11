// spec: specs/07-close-and-reveal.md § 9.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Viewer context", () => {
  test("A latecomer sees the full reveal and 'You didn't vote this time.'", async ({
    browser,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada", "Kai"] },
        { label: "Ramen", votes: ["Noor", "Theo"] },
        { label: "Burgers", votes: ["Lena"] },
      ],
    });

    const freshContext = await browser.newContext();
    try {
      const freshPage = await freshContext.newPage();
      await freshPage.goto(poll.votePath);

      await expect(freshPage.getByText("Priya")).toBeVisible();
      await expect(freshPage.getByText("Ada")).toBeVisible();
      await expect(freshPage.getByText("Kai")).toBeVisible();
      await expect(freshPage.getByText("Noor")).toBeVisible();
      await expect(freshPage.getByText("Theo")).toBeVisible();
      await expect(freshPage.getByText("Lena")).toBeVisible();

      await expect(
        freshPage.getByText("You didn\u2019t vote this time."),
      ).toBeVisible();
      await expect(
        freshPage.getByRole("textbox", { name: "Your name" }),
      ).toHaveCount(0);
      await expect(
        freshPage.getByRole("button", { name: /cast my vote/i }),
      ).toHaveCount(0);

      await expect(freshPage.getByText("You", { exact: true })).toHaveCount(0);
    } finally {
      await freshContext.close();
    }
  });
});
