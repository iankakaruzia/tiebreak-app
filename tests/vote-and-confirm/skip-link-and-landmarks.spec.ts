// spec: specs/04-vote-and-confirm.md § 8.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Layout and accessibility", () => {
  test("Skip link and landmarks", async ({ page, seedPoll }) => {
    // 1. Fixture: default open poll. Press Tab once from page load.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.votePath);

    // expect: 'Skip to content' link exists and points to #main-content
    const skipLink = page.getByRole("link", { name: /skip to content/i });
    await expect(skipLink).toHaveAttribute("href", "#main-content");

    // Tab press to first focusable element
    await page.keyboard.press("Tab");

    // expect: 'Skip to content' link receives focus and becomes visible
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();

    // Activating it moves to main#main-content
    await page.keyboard.press("Enter");
    const main = page.locator("main#main-content");
    await expect(main).toBeVisible();

    // expect: Page has banner and main landmarks and one h1 (the poll title)
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Pizza night: what are we ordering?",
      }),
    ).toBeVisible();

    // expect: Name field has a visible label 'Your name'
    await expect(
      page.getByRole("textbox", { name: "Your name" }),
    ).toBeVisible();

    // expect: radiogroups named 'Pick a face' and 'Pick a colour'
    await expect(
      page.getByRole("radiogroup", { name: "Pick a face" }),
    ).toBeVisible();
    await expect(
      page.getByRole("radiogroup", { name: "Pick a colour" }),
    ).toBeVisible();

    // expect: option fieldset legend 'Pick one'
    await expect(page.getByRole("group", { name: "Pick one" })).toBeVisible();
  });
});
