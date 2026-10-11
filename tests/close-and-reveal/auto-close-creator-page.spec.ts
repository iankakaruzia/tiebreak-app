// spec: specs/07-close-and-reveal.md § 3.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Auto-close on owner surfaces", () => {
  test("Expired poll settles when the creator opens the creator page", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "expired",
      options: [
        { label: "Detroit-style", votes: ["Priya", "Ada", "Kai"] },
        { label: "Pepperoni", votes: ["Noor", "Theo"] },
        { label: "Margherita", votes: ["Lena"] },
      ],
    });

    await page.goto(poll.creatorPath);

    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();
    const winnerRegion = page.getByRole("region", { name: "Winning option" });
    await expect(
      winnerRegion.getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();
    await expect(winnerRegion.getByText("3 votes · won by 1")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Reopen voting" }),
    ).toBeVisible();

    await expect(page.getByText("Voting open")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "End voting" })).toHaveCount(
      0,
    );
  });
});
