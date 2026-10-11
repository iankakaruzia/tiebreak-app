// spec: specs/08-hardening.md § 1.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  expectNoHorizontalOverflow,
  openConfirmDialog,
  openSuggestDialog,
  PHONE_320_SHORT,
  PHONE_375,
  voteReceipt,
} from "./helpers";

test.describe("Responsive 320: guest and voter routes", () => {
  test("Confirm dialog, suggest dialog and post-vote race fit at 320 and 375 without overflow", async ({
    page,
    browser,
    seedPoll,
  }) => {
    test.slow();
    for (const viewport of [PHONE_320_SHORT, PHONE_375]) {
      const poll = await seedPoll({
        suggestionsEnabled: true,
        options: [
          { label: "Tacos", votes: 2 },
          { label: "Ramen", votes: 1 },
          "Burgers",
        ],
      });
      await page.setViewportSize(viewport);
      await page.goto(poll.votePath);

      const dialog = await openConfirmDialog(page, {
        name: "Sam",
        option: "Ramen",
      });
      await expectNoHorizontalOverflow(
        page,
        `confirm dialog at ${viewport.width}px`,
      );

      await dialog.getByRole("button", { name: "Yes, cast it" }).click();
      await expect(voteReceipt(page)).toBeVisible();
      await expectNoHorizontalOverflow(page, `race at ${viewport.width}px`);
    }

    const poll = await seedPoll({ suggestionsEnabled: true });
    const freshContext = await browser.newContext({
      viewport: PHONE_320_SHORT,
    });
    try {
      const freshPage = await freshContext.newPage();
      await freshPage.goto(poll.votePath);
      await openSuggestDialog(freshPage);
      await expectNoHorizontalOverflow(freshPage, "suggest dialog at 320px");
    } finally {
      await freshContext.close();
    }
  });
});
