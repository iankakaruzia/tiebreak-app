// spec: specs/08-hardening.md § 5.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { LATECOMER_NOTE } from "./helpers";

test.describe("Latecomer and closed states", () => {
  test("Voter who already voted returns after close and sees the reveal with You", async ({
    page,
    seedPoll,
    asVoter,
  }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });
    const [priya] = poll.voters;
    if (!priya) throw new Error("Expected a seeded voter");
    await asVoter(poll.id, priya.token);

    await page.goto(poll.votePath);

    const winner = page.getByRole("region", { name: "Winning option" });
    await expect(winner.getByRole("heading", { name: "Tacos" })).toBeVisible();
    await expect(winner.getByText("You", { exact: true })).toBeVisible();
    await expect(winner.getByText("Ada", { exact: true })).toBeVisible();
    await expect(page.getByText(LATECOMER_NOTE)).toHaveCount(0);
  });
});
