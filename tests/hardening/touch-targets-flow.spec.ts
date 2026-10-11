// spec: specs/08-hardening.md § 3.6
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  cancelSuggestDialog,
  openConfirmDialog,
  openSuggestDialog,
  PHONE_320,
  PHONE_375,
  undersizedControls,
  voteReceipt,
} from "./helpers";

test.describe("Reflow and touch targets", () => {
  test("Touch targets in dialogs, race and reveal are at least 44x44 at 320 and 375", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    for (const viewport of [PHONE_320, PHONE_375]) {
      const at = `at ${viewport.width}px`;
      const poll = await seedPoll({
        suggestionsEnabled: true,
        options: [{ label: "Tacos", votes: 2 }, "Ramen", "Burgers"],
      });
      await page.setViewportSize(viewport);
      await page.goto(poll.votePath);

      const suggest = await openSuggestDialog(page);
      expect
        .soft(await undersizedControls(suggest), `suggest dialog ${at}`)
        .toEqual([]);
      await cancelSuggestDialog(page);

      const confirm = await openConfirmDialog(page, {
        name: "Sam",
        option: "Ramen",
      });
      expect
        .soft(await undersizedControls(confirm), `confirm dialog ${at}`)
        .toEqual([]);

      await confirm.getByRole("button", { name: "Yes, cast it" }).click();
      await expect(voteReceipt(page)).toBeVisible();
      expect
        .soft(await undersizedControls(page.getByRole("main")), `race ${at}`)
        .toEqual([]);

      const settled = await seedPoll({
        state: "settled",
        options: [
          { label: "Tacos", votes: ["Priya", "Ada"] },
          { label: "Ramen", votes: ["Kai"] },
        ],
      });
      await page.goto(settled.votePath);
      await expect(
        page.getByRole("region", { name: "Winning option" }),
      ).toBeVisible();
      expect
        .soft(await undersizedControls(page.getByRole("main")), `reveal ${at}`)
        .toEqual([]);
    }
  });
});
