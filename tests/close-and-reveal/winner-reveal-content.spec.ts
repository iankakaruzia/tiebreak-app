// spec: specs/07-close-and-reveal.md § 7.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { backerChip } from "./helpers";

test.describe("Winner reveal", () => {
  test("Winner reveal content for the PIZZA poll", async ({
    page,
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
        "Anchovy",
      ],
    });

    await page.goto(poll.creatorPath);

    await expect(
      page.getByText("Pizza night: what are we ordering?"),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();

    const winnerRegion = page.getByRole("region", { name: "Winning option" });
    await expect(winnerRegion.getByText("✓ Winner")).toBeVisible();
    await expect(
      winnerRegion.getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();
    await expect(winnerRegion.getByText("Suggested by Priya")).toBeVisible();
    await expect(winnerRegion.getByText("3 votes · won by 1")).toBeVisible();
    await expect(winnerRegion.getByText("Backed by")).toBeVisible();
    await expect(backerChip(winnerRegion, "Priya")).toBeVisible();
    await expect(backerChip(winnerRegion, "Ada")).toBeVisible();
    await expect(backerChip(winnerRegion, "Kai")).toBeVisible();

    const fullResults = page.getByRole("region", { name: "Full results" });
    const pepperoniRow = fullResults.getByText("Pepperoni");
    await expect(pepperoniRow).toBeVisible();
    await expect(fullResults.getByText("2 votes").first()).toBeVisible();
    await expect(fullResults.getByText("Noor")).toBeVisible();
    await expect(fullResults.getByText("Theo")).toBeVisible();

    await expect(fullResults.getByText("Margherita")).toBeVisible();
    await expect(fullResults.getByText("Lena")).toBeVisible();

    await expect(fullResults.getByText("Anchovy")).toBeVisible();
    await expect(fullResults.getByText("Nobody took this one")).toBeVisible();

    await expect(
      page.getByText(/6 votes in\. Closed .+ by Casey Tester\./),
    ).toBeVisible();
  });
});
