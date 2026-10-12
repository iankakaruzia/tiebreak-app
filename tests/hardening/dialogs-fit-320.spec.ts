// spec: specs/08-hardening.md § 3.7
// seed: tests/seed.voter.spec.ts
// bug: B21

import type { Locator } from "@playwright/test";
import { expect, test } from "../fixtures";
import {
  cancelSuggestDialog,
  knownBugFromHereOn,
  openConfirmDialog,
  openSuggestDialog,
  PHONE_320_SHORT,
} from "./helpers";

async function expectDialogFits(dialog: Locator, controls: Locator[]) {
  const scrollsInternally = await dialog.evaluate(
    (element) =>
      element.scrollHeight > element.clientHeight &&
      /auto|scroll/.test(getComputedStyle(element).overflowY),
  );
  const box = await dialog.boundingBox();
  if (!box) throw new Error("Dialog has no bounding box");
  if (!scrollsInternally) {
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(PHONE_320_SHORT.height);
  }
  for (const control of controls) {
    await control.scrollIntoViewIfNeeded();
    await expect(control).toBeInViewport({ ratio: 1 });
    await control.click({ trial: true });
  }
}

test.describe("Reflow and touch targets", () => {
  test("Confirm, suggest and reopen dialogs fit a 320x568 viewport", async ({
    page,
    isMobile,
    creator,
    seedPoll,
  }) => {
    test.slow();
    const poll = await seedPoll({ suggestionsEnabled: true });
    await page.setViewportSize(PHONE_320_SHORT);
    await page.goto(poll.votePath);

    const suggest = await openSuggestDialog(page);
    await suggest.getByRole("textbox", { name: "Your idea" }).fill("Pho");
    await suggest.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await expectDialogFits(suggest, [
      suggest.getByRole("textbox", { name: "Your idea" }),
      suggest.getByRole("textbox", { name: "Your name" }),
      suggest.getByRole("button", { name: "Send suggestion" }),
      suggest.getByRole("button", { name: "Cancel" }),
    ]);
    await cancelSuggestDialog(page);

    const confirm = await openConfirmDialog(page, {
      name: "Sam",
      option: "Ramen",
    });
    await expectDialogFits(confirm, [
      confirm.getByRole("button", { name: "Yes, cast it" }),
      confirm.getByRole("button", { name: "Go back" }),
    ]);

    knownBugFromHereOn(
      "B21: the overflowing scaffold header widens the mobile layout viewport, so the reveal's buttons never settle for a tap",
      isMobile,
    );
    const settled = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [{ label: "Tacos", votes: ["Priya"] }, "Ramen"],
    });
    await page.goto(settled.creatorPath);
    await page.getByRole("button", { name: "Reopen voting" }).click();
    const reopen = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(reopen).toBeVisible();
    await expectDialogFits(reopen, [
      reopen.getByLabel("New closing time"),
      ...(await reopen.getByRole("button").all()),
    ]);
  });
});
