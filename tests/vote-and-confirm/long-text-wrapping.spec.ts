// spec: specs/04-vote-and-confirm.md § 8.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Layout and accessibility", () => {
  test.fixme("Long labels and a 15-word title wrap without overflow", async ({
    // B38: Unbroken option labels overflow the confirmation dialog.
    page,
    seedPoll,
  }) => {
    // 1. Fixture: seedPoll with a 15-word title and options including a 60-character unbroken label and a 3-line label.
    const longTitle =
      "Choose your favourite pizza topping for the big Friday night crew dinner";
    const longLabel = "A".repeat(60); // 60 unbroken characters
    const multilineLabel =
      "First line option\nSecond line detail\nThird line note";

    const poll = await seedPoll({
      title: longTitle,
      creatorName: "Morgan",
      options: [longLabel, "Short option", multilineLabel],
    });

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(poll.votePath);

    // expect: Title wraps fully (no clipping, no horizontal scroll)
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, "Horizontal overflow at 320px with long title").toBe(0);

    // expect: Option rows grow in height (no overflow)
    const pickOne = page.getByRole("group", { name: "Pick one" });
    await expect(pickOne).toBeVisible();

    // Select the long option and open the dialog
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: longLabel })
      .click({ force: true });
    await page
      .getByRole("button", { name: /cast my vote/i })
      .click({ force: true });

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();

    // expect: Dialog 'Your pick' shows the long label wrapped
    await expect(dialog.getByText(longLabel)).toBeVisible();

    // expect: No horizontal scroll with dialog open
    const overflowWithDialog = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflowWithDialog, "Horizontal overflow with dialog").toBe(0);
  });
});
