// spec: specs/08-hardening.md § 5.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton, LATECOMER_NOTE } from "./helpers";

test.describe("Latecomer and closed states", () => {
  test("First-time visitor to a settled poll sees the reveal and cannot vote", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "settled",
      suggestionsEnabled: true,
      options: [
        { label: "Tacos", votes: ["Priya", "Ada", "Kai"] },
        { label: "Ramen", votes: ["Noor"] },
        "Burgers",
      ],
    });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("heading", { level: 1, name: "It’s settled." }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Winning option" })
        .getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(page.getByText(LATECOMER_NOTE)).toBeVisible();

    await expect(page.getByRole("textbox")).toHaveCount(0);
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(castButton(page)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Suggest something else" }),
    ).toHaveCount(0);
  });
});
