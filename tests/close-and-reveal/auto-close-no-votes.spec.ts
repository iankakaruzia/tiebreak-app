// spec: specs/07-close-and-reveal.md § 2.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Auto-close on public surface", () => {
  test("Expired poll with zero votes settles as 'Nobody voted.'", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "expired",
      options: ["Tacos", "Ramen"],
    });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("heading", { name: "Nobody voted.", level: 1 }),
    ).toBeVisible();
    const nobodyTexts = page.getByText("Nobody took this one");
    await expect(nobodyTexts).toHaveCount(2);
    await expect(
      page.getByText(/0 votes in\. Closed .+ by Casey Tester\./),
    ).toBeVisible();
  });
});
