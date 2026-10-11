// spec: specs/07-close-and-reveal.md § 8.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Tie and no-vote reveal", () => {
  test("Nobody voted reveal", async ({ page, seedPoll }) => {
    const poll = await seedPoll({
      state: "settled",
      options: ["Tacos", "Ramen"],
    });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("heading", { name: "Nobody voted.", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("Winner")).toHaveCount(0);
    await expect(page.getByText("Tied at")).toHaveCount(0);

    await expect(page.getByText("Nobody took this one")).toHaveCount(2);

    await expect(
      page.getByText(/0 votes in\. Closed .+ by Casey Tester\./),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Copy result" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
  });
});
