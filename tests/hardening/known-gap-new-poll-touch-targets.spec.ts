// spec: specs/08-hardening.md § 14.4
// seed: tests/seed.spec.ts
// bug: B23

import { expect, test } from "../fixtures";
import {
  knownBug,
  knownBugTest,
  MIN_TOUCH_TARGET_PX,
  PHONE_320,
} from "./helpers";

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Create form controls below 44px at 320px",
    knownBug(
      "B23: the suggestions switch is 68x40 and the Cancel link is 48x23 at 320px",
    ),
    async ({ page, creator: _creator }) => {
      await page.setViewportSize(PHONE_320);
      await page.goto("/polls/new");

      for (const [name, control] of [
        [
          "Let voters suggest options",
          page.getByRole("switch", { name: "Let voters suggest options" }),
        ],
        ["Cancel", page.getByRole("link", { name: "Cancel" })],
      ] as const) {
        await control.scrollIntoViewIfNeeded();
        const box = await control.boundingBox();
        if (!box) throw new Error(`${name} has no bounding box`);
        expect
          .soft(box.width, `${name} width`)
          .toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
        expect
          .soft(box.height, `${name} height`)
          .toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
      }
    },
  );
});
