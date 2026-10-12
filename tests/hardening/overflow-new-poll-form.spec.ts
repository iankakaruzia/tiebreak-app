// spec: specs/08-hardening.md § 2.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import {
  expectFullyOnScreen,
  expectNoHorizontalOverflow,
  PHONE_320,
} from "./helpers";

test.describe("Responsive 320: creator routes", () => {
  test("Create poll form has no horizontal scroll at 320", async ({
    page,
    creator: _creator,
  }) => {
    await page.setViewportSize(PHONE_320);
    await page.goto("/polls/new");
    await expect(
      page.getByRole("heading", { level: 1, name: "New poll" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page, "/polls/new with 2 options");

    const addOption = page.getByRole("button", { name: "Add an option" });
    for (let count = 3; count <= 10; count++) {
      await addOption.click();
      await expect(
        page.getByRole("textbox", { name: `Option ${count}`, exact: true }),
      ).toBeVisible();
    }

    await expectNoHorizontalOverflow(page, "/polls/new with 10 options");
    await expectFullyOnScreen(
      page.getByRole("button", { name: "Create poll" }),
      "Create poll",
    );
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
});
