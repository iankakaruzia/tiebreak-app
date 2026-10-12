// spec: specs/08-hardening.md § 1.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  castButton,
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  PHONE_320,
  PHONE_375,
} from "./helpers";

test.describe("Responsive 320: guest and voter routes", () => {
  test("Vote ballot has no horizontal scroll at 320 and 375", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({ options: ["Tacos", "Ramen", "Burgers"] });

    for (const viewport of [PHONE_320, PHONE_375]) {
      await page.setViewportSize(viewport);
      await page.goto(poll.votePath);
      await expect(
        page.getByRole("heading", { level: 1, name: poll.title }),
      ).toBeVisible();

      await expectNoHorizontalOverflow(page, `ballot at ${viewport.width}px`);

      const reachable = [
        page.getByRole("textbox", { name: "Your name" }),
        ...(await page
          .getByRole("radiogroup", { name: "Pick a face" })
          .getByRole("radio")
          .all()),
        ...(await page
          .getByRole("radiogroup", { name: "Pick a colour" })
          .getByRole("radio")
          .all()),
        ...(await page
          .getByRole("group", { name: "Pick one" })
          .getByRole("radio")
          .all()),
        castButton(page),
      ];
      for (const control of reachable) {
        await expectInsideViewportWidth(control, "ballot control");
      }
      expect(await page.evaluate(() => window.scrollX)).toBe(0);
    }
  });
});
