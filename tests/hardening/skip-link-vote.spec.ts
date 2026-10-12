// spec: specs/08-hardening.md § 7.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton, focusIsInside } from "./helpers";

test.describe("Keyboard and focus: voter", () => {
  test("Skip link on the vote page moves focus to main", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll();
    await page.goto(poll.votePath);
    await expect(castButton(page)).toBeVisible();

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);

    await page.keyboard.press("Tab");
    expect(await focusIsInside(page.getByRole("main"))).toBe(true);
    await expect(
      page.getByRole("textbox", { name: "Your name" }),
    ).toBeFocused();
  });
});
