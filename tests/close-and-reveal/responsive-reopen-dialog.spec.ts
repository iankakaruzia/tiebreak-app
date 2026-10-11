/// <reference lib="dom" />
// spec: specs/07-close-and-reveal.md § 14.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Motion and responsive (creator dialog)", () => {
  test("Reopen dialog is usable at 320px", async ({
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

    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "Reopen voting" }).click();

    const dialog = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog).toBeVisible();

    const dialogBox = await dialog.boundingBox();
    expect(dialogBox).toBeTruthy();
    expect((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0)).toBeLessThanOrEqual(
      320,
    );

    const field = dialog.locator("#reopen-closes-at");
    await expect(field).toBeVisible();

    const reopenBtn = dialog.getByRole("button", { name: "Reopen voting" });
    await expect(reopenBtn).toBeVisible();

    const keepBtn = dialog.getByRole("button", { name: "Keep it closed" });
    await expect(keepBtn).toBeVisible();

    const reopenBtnBox = await reopenBtn.boundingBox();
    expect(reopenBtnBox?.height).toBeGreaterThanOrEqual(44);

    const keepBtnBox = await keepBtn.boundingBox();
    expect(keepBtnBox?.height).toBeGreaterThanOrEqual(44);

    await reopenBtn.click();
    await expect(page.getByText("Voting open")).toBeVisible();
  });
});
