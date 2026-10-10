// spec: specs/04-vote-and-confirm.md § 8.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Layout and accessibility", () => {
  test.fixme("No horizontal scroll at 320px and 375px", async ({
    // B37: The confirmation dialog overflows at 320px.
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Set viewport 320x640, then 375x667. Measure scrollWidth - clientWidth.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    // Check at 320px
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(poll.votePath);

    const overflow320 = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );

    // expect: Difference is 0 at 320px (verified live for the ballot)
    expect(overflow320, "Horizontal overflow at 320px").toBe(0);

    // Check with the confirm dialog open at 320px
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();

    const overflow320Dialog = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    // PRODUCT DEFECT: dialog overflows ~19px at 320px viewport (spec expects 0)
    expect(overflow320Dialog, "Horizontal overflow at 320px with dialog").toBe(
      0,
    );

    // Close the dialog
    await page.keyboard.press("Escape");

    // Check at 375px
    await page.setViewportSize({ width: 375, height: 667 });
    await page.reload();

    const overflow375 = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );

    // expect: Difference is 0 at 375px
    expect(overflow375, "Horizontal overflow at 375px").toBe(0);
  });
});
