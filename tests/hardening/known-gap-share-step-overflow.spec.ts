// spec: specs/08-hardening.md § 14.1
// seed: tests/seed.spec.ts
// bug: B19

import { expect, test } from "../fixtures";
import {
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  knownBug,
  knownBugTest,
  PHONE_320,
} from "./helpers";

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Share step overflows horizontally at 320px",
    knownBug(
      "B19: the share URL pill never truncates, so scrollWidth is about 708px at 320px",
    ),
    async ({ page, creator: _creator }) => {
      await page.setViewportSize(PHONE_320);
      await page.goto("/polls/new");
      await page.getByLabel("What are you deciding?").fill("Short");
      await page.getByRole("textbox", { name: "Option 1" }).fill("A");
      await page.getByRole("textbox", { name: "Option 2" }).fill("B");
      await page.getByRole("button", { name: "Create poll" }).click();
      await expect(page.getByText("Poll created")).toBeVisible();

      await expectNoHorizontalOverflow(page, "share step");
      await expectInsideViewportWidth(
        page.getByText(/\/p\/[0-9a-f-]{36}/).first(),
        "share URL pill",
      );
    },
  );
});
