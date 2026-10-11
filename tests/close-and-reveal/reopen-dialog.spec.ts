// spec: specs/07-close-and-reveal.md § 11.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { focusIsInsideDialog, SETTLED_HEADING } from "./helpers";

test.describe("Reopen", () => {
  test("Reopen dialog defaults, focus and dismissal", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      title: "Pizza night: what are we ordering?",
      options: [
        {
          label: "Detroit-style",
          votes: ["Priya", "Ada", "Kai"],
          suggestedBy: "Priya",
        },
        { label: "Pepperoni", votes: ["Noor", "Theo"] },
        { label: "Margherita", votes: ["Lena"] },
      ],
    });

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "Reopen voting" }).click();

    const dialog = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByText(/this brings the poll back for another round/i),
    ).toBeVisible();

    const field = dialog.locator("#reopen-closes-at");
    await expect(field).toBeVisible();
    await expect(field).toBeFocused();

    const fieldValue = await field.inputValue();
    expect(fieldValue).toBeTruthy();
    const fieldDate = new Date(fieldValue);
    const nowPlus24h = new Date(Date.now() + 24 * 60 * 60_000);
    expect(Math.abs(fieldDate.getTime() - nowPlus24h.getTime())).toBeLessThan(
      2 * 60_000,
    );

    const minAttr = await field.getAttribute("min");
    expect(minAttr).toBeTruthy();

    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      expect(await focusIsInsideDialog(page)).toBe(true);
    }
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Shift+Tab");
      expect(await focusIsInsideDialog(page)).toBe(true);
    }

    await page.keyboard.press("Escape");

    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: SETTLED_HEADING, level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Reopen voting" }),
    ).toBeFocused();

    await page.getByRole("button", { name: "Reopen voting" }).click();
    const dialog2 = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog2).toBeVisible();

    const field2 = dialog2.locator("#reopen-closes-at");
    const fieldValue2 = await field2.inputValue();
    expect(fieldValue2).toBeTruthy();

    await dialog2.getByRole("button", { name: "Keep it closed" }).click();

    await expect(dialog2).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: SETTLED_HEADING, level: 1 }),
    ).toBeVisible();
  });
});
