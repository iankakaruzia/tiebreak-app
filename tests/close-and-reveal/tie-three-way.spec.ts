// spec: specs/07-close-and-reveal.md § 8.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Tie and no-vote reveal", () => {
  test("Three-way tie wording", async ({ page, seedPoll }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai", "Noor"] },
        { label: "Burgers", votes: ["Theo", "Lena"] },
        { label: "Pizza", votes: ["Sam"] },
      ],
    });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("heading", { name: "Tied at 2 votes each.", level: 1 }),
    ).toBeVisible();

    const tiedRegion = page.getByRole("region", { name: "Tied options" });
    await expect(
      tiedRegion.getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(
      tiedRegion.getByRole("heading", { name: "Ramen" }),
    ).toBeVisible();
    await expect(
      tiedRegion.getByRole("heading", { name: "Burgers" }),
    ).toBeVisible();

    await expect(
      page.getByText(/Tacos and Ramen and Burgers finished level/),
    ).toBeVisible();

    const fullResults = page.getByRole("region", { name: "Full results" });
    await expect(fullResults.getByText("Pizza")).toBeVisible();
    await expect(fullResults.getByText("1 vote")).toBeVisible();

    await expect(page.getByText("✓ Winner")).toHaveCount(0);
  });
});
