// spec: specs/07-close-and-reveal.md § 8.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Tie and no-vote reveal", () => {
  test("Two-way tie reveal", async ({ page, seedPoll }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Cats", votes: ["Ann"] },
        { label: "Dogs", votes: ["Bob"] },
      ],
    });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("heading", { name: "Tied at 1 votes each.", level: 1 }),
    ).toBeVisible();

    await expect(
      page.getByText(
        "Cats and Dogs finished level. Nobody wins this one \u2014 someone\u2019s going to have to flip a coin or choose again.",
      ),
    ).toBeVisible();

    const tiedRegion = page.getByRole("region", { name: "Tied options" });
    await expect(
      tiedRegion.getByRole("heading", { name: "Cats" }),
    ).toBeVisible();
    await expect(
      tiedRegion.getByRole("heading", { name: "Dogs" }),
    ).toBeVisible();
    await expect(tiedRegion.getByText("Tied").first()).toBeVisible();
    await expect(tiedRegion.getByText("Ann")).toBeVisible();
    await expect(tiedRegion.getByText("Bob")).toBeVisible();

    await expect(page.getByText("Winner")).toHaveCount(0);
    await expect(page.getByText("✓ Winner")).toHaveCount(0);
  });
});
