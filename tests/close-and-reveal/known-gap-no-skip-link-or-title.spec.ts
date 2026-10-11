// spec: specs/07-close-and-reveal.md § 15.5
// seed: tests/seed.voter.spec.ts
// bug: B25/B26

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B25/B26: Reveal has no skip link and a static page title
  "[KNOWN GAP] Reveal has no skip link and a static page title", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    await page.goto(poll.votePath);
    await page.keyboard.press("Tab");

    await expect(page.locator(":focus")).toHaveText(/skip to (main )?content/i);
    await expect(page).toHaveTitle(/it.s settled|tacos wins/i);
  });
});
