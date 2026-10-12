// spec: specs/08-hardening.md § 3.5
// seed: tests/seed.voter.spec.ts
// bug: B22

import { expect, test } from "../fixtures";
import {
  knownBug,
  knownBugTest,
  PHONE_375,
  undersizedControls,
} from "./helpers";

test.describe("Reflow and touch targets", () => {
  knownBugTest(
    "Touch targets on the ballot are at least 44x44 at 375px",
    knownBug("B22: face buttons are 43.5px at 375px wide, below 44px"),
    async ({ page, seedPoll }) => {
      const poll = await seedPoll({ suggestionsEnabled: true });
      await page.setViewportSize(PHONE_375);
      await page.goto(poll.votePath);
      await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
      await page.getByRole("radio", { name: "Ramen" }).check();
      await expect(
        page.getByRole("button", { name: "Suggest something else" }),
      ).toBeVisible();

      expect(await undersizedControls(page.locator("body"))).toEqual([]);
    },
  );
});
