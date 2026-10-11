// spec: specs/08-hardening.md § 5.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton, LATECOMER_NOTE } from "./helpers";

test.describe("Latecomer and closed states", () => {
  test("First-time visitor to an expired-while-away poll gets the reveal", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "expired",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("heading", { level: 1, name: "It’s settled." }),
    ).toBeVisible();
    await expect(page.getByText("Voting closed")).toBeVisible();
    await expect(page.getByText(LATECOMER_NOTE)).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(castButton(page)).toHaveCount(0);
  });
});
