// spec: specs/07-close-and-reveal.md § 2.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Auto-close on public surface", () => {
  test("Expired poll settles on the next public page read", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "expired",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
        "Burgers",
      ],
    });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();
    const winnerRegion = page.getByRole("region", { name: "Winning option" });
    await expect(
      winnerRegion.getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(winnerRegion.getByText("2 votes · won by 1")).toBeVisible();
    await expect(winnerRegion.getByText("Priya")).toBeVisible();
    await expect(winnerRegion.getByText("Ada")).toBeVisible();

    await expect(
      page.getByText(/3 votes in\. Closed .+ by Casey Tester\./),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toHaveCount(0);

    const fullResults = page.getByRole("region", { name: "Full results" });
    const burgersRow = fullResults.getByText("Burgers");
    await expect(burgersRow).toBeVisible();
    await expect(page.getByText("Nobody took this one").first()).toBeVisible();
  });
});
