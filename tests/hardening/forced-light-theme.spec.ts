// spec: specs/08-hardening.md § 11.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton, tokenColour } from "./helpers";

test.describe("Motion and resilience", () => {
  test("Light theme forced when the OS prefers dark", async ({
    page,
    seedPoll,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    const poll = await seedPoll();

    for (const route of [poll.votePath, "/"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (route === poll.votePath) await expect(castButton(page)).toBeVisible();

      const body = page.locator("body");
      await expect
        .soft(body, `${route} background`)
        .toHaveCSS("background-color", tokenColour("cream"));
      await expect
        .soft(body, `${route} text`)
        .toHaveCSS("color", tokenColour("cocoa"));
      await expect
        .soft(page.locator("html"), `${route} color-scheme`)
        .toHaveCSS("color-scheme", "light");
    }
  });
});
