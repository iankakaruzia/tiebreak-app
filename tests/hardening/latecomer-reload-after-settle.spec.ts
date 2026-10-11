// spec: specs/08-hardening.md § 5.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton, LATECOMER_NOTE } from "./helpers";

const CLOSES_IN_MS = 5000;
const SERVER_CLOCK_MARGIN_MS = 500;

test.describe("Latecomer and closed states", () => {
  test("Visitor who opened the ballot while open then reloads after settle gets the reveal", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    const now = Date.now();
    const poll = await seedPoll({
      now,
      closesInMs: CLOSES_IN_MS,
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    await page.goto(poll.votePath);
    await expect(castButton(page)).toBeVisible();

    await page.waitForFunction(
      (deadline) => Date.now() >= deadline,
      now + CLOSES_IN_MS + SERVER_CLOCK_MARGIN_MS,
    );
    await page.reload();

    await expect(
      page.getByRole("heading", { level: 1, name: "It’s settled." }),
    ).toBeVisible();
    await expect(page.getByText(LATECOMER_NOTE)).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(castButton(page)).toHaveCount(0);
    await expect(page.getByText("This poll is missing.")).toHaveCount(0);
  });
});
