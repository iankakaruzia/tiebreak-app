// spec: specs/07-close-and-reveal.md § 7.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { backerChip } from "./helpers";

test.describe("Winner reveal", () => {
  test("Winner card for a tied-looking margin of one with 12 backers lists everyone", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [
        {
          label: "Tacos",
          votes: [
            "Priya",
            "Ada",
            "Kai",
            "Noor",
            "Theo",
            "Lena",
            "Jonah",
            "Sam",
            "Voter 9",
            "Voter 10",
            "Voter 11",
            "Voter 12",
          ],
        },
        {
          label: "Ramen",
          votes: [
            "R1",
            "R2",
            "R3",
            "R4",
            "R5",
            "R6",
            "R7",
            "R8",
            "R9",
            "R10",
            "R11",
          ],
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const winnerRegion = page.getByRole("region", { name: "Winning option" });
    await expect(winnerRegion.getByText("12 votes · won by 1")).toBeVisible();

    for (const name of [
      "Priya",
      "Ada",
      "Kai",
      "Noor",
      "Theo",
      "Lena",
      "Jonah",
      "Sam",
      "Voter 9",
      "Voter 10",
      "Voter 11",
      "Voter 12",
    ]) {
      await expect(backerChip(winnerRegion, name)).toBeVisible();
    }

    const fullResults = page.getByRole("region", { name: "Full results" });
    await expect(fullResults.getByText("11 votes")).toBeVisible();
    for (const name of [
      "R1",
      "R2",
      "R3",
      "R4",
      "R5",
      "R6",
      "R7",
      "R8",
      "R9",
      "R10",
      "R11",
    ]) {
      await expect(backerChip(fullResults, name)).toBeVisible();
    }
  });
});
