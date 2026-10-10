// spec: specs/03-create-and-share.md § 7.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Navigation, responsive and keyboard", () => {
  test("Form has no horizontal scroll at 320px", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new at a 320x700 viewport.
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/polls/new");

    // expect: scrollWidth <= 320 on the form
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidth).toBeLessThanOrEqual(320);

    // expect: Every control is fully within the viewport
    for (const selector of [
      "#poll-title",
      "#option-0",
      "#option-1",
      '[aria-label="Remove option 1"]',
      '[aria-label="Remove option 2"]',
      '[role="switch"]',
      '[type="submit"]',
    ]) {
      const box = await page.locator(selector).first().boundingBox();
      if (box) {
        expect(
          box.x + box.width,
          `${selector} right edge overflows 320px`,
        ).toBeLessThanOrEqual(320);
      }
    }
  });

  test.fixme("[KNOWN GAP B19] Share step has no horizontal scroll at 320px", async ({
    page,
    creator: _creator,
  }) => {
    // B19: Share step overflows horizontally.
    // scrollWidth ~708px in a 320px viewport on a short title.
    // The URL pill never truncates.

    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Short");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    await page.getByRole("button", { name: "Create poll" }).click();
    await expect(page.getByText("Poll created")).toBeVisible();

    // expect: scrollWidth <= 320 and the URL pill truncates within the viewport
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidth).toBeLessThanOrEqual(320);
  });
});
