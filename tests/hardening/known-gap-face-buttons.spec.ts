// spec: specs/08-hardening.md § 14.9
// seed: tests/seed.spec.ts
// bug: B22

import { expect, test } from "../fixtures";
import {
  knownBug,
  knownBugTest,
  MIN_TOUCH_TARGET_PX,
  PHONE_320,
} from "./helpers";

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Face buttons are below 44px on narrow viewports",
    knownBug("B22: face buttons are 32x32 at 320px wide"),
    async ({ page, seedPoll }) => {
      const poll = await seedPoll();
      await page.setViewportSize(PHONE_320);
      await page.goto(poll.votePath);

      const faces = page
        .getByRole("radiogroup", { name: "Pick a face" })
        .getByRole("radio");
      await expect(faces).toHaveCount(6);
      for (const face of await faces.all()) {
        const box = await face.boundingBox();
        if (!box) throw new Error("Face button has no bounding box");
        expect.soft(box.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
        expect.soft(box.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
      }
    },
  );
});
