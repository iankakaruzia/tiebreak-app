// spec: specs/08-hardening.md § 3.8
// seed: tests/seed.voter.spec.ts

import type { Page } from "@playwright/test";
import { expect, test } from "../fixtures";
import {
  castButton,
  clippedText,
  DESKTOP,
  expectFullyOnScreen,
  expectNoHorizontalOverflow,
  openConfirmDialog,
  PHONE_320,
  voteReceipt,
} from "./helpers";

function scalingText(page: Page) {
  return {
    heading: page.getByRole("heading", { level: 1 }),
    label: page.getByText("Your name", { exact: true }),
    legend: page.getByText("Pick one", { exact: true }),
    button: castButton(page),
  };
}

async function fontSizes(page: Page) {
  const sizes: Record<string, number> = {};
  for (const [name, text] of Object.entries(scalingText(page))) {
    sizes[name] = await text.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).fontSize),
    );
  }
  return sizes;
}

test.describe("Reflow and touch targets", () => {
  test("Vote page remains usable at 400% zoom equivalent and 200% text size", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    const zoomed = await seedPoll();
    await page.setViewportSize(PHONE_320);
    await page.goto(zoomed.votePath);
    await expectNoHorizontalOverflow(page, "ballot at 400% zoom");

    const dialog = await openConfirmDialog(page, {
      name: "Sam",
      option: "Ramen",
    });
    const yes = dialog.getByRole("button", { name: "Yes, cast it" });
    await expectFullyOnScreen(yes, "Yes, cast it");
    await yes.click();
    await expect(voteReceipt(page)).toBeVisible();
    await expectNoHorizontalOverflow(page, "race at 400% zoom");
    expect(await page.evaluate(() => window.scrollX)).toBe(0);

    const scaled = await seedPoll();
    await page.setViewportSize(DESKTOP);
    await page.goto(scaled.votePath);
    await expect(castButton(page)).toBeVisible();
    const before = await fontSizes(page);

    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });

    const after = await fontSizes(page);
    for (const [name, size] of Object.entries(before)) {
      expect
        .soft(after[name], `${name} scales with the root`)
        .toBeCloseTo(size * 2, 0);
    }
    await expectNoHorizontalOverflow(page, "ballot at 200% text");
    for (const [name, text] of Object.entries(scalingText(page))) {
      expect.soft(await clippedText(text), `${name} is clipped`).toEqual([]);
    }
    const options = page.getByRole("group", { name: "Pick one" });
    for (const label of ["Tacos", "Ramen", "Burgers"]) {
      expect
        .soft(await clippedText(options.getByText(label, { exact: true })))
        .toEqual([]);
    }
    const cut = await castButton(page).evaluate(
      (button) => button.scrollHeight > button.clientHeight + 1,
    );
    expect.soft(cut, "cast button text is cut by a fixed height").toBe(false);
  });
});
