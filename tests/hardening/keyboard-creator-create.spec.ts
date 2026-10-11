// spec: specs/08-hardening.md § 8.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { expectVisibleFocusIndicator, tabTo } from "./helpers";

test.describe("Keyboard and focus: creator", () => {
  test("Creator completes dashboard to share step by keyboard", async ({
    page,
    browserName,
    creator,
  }) => {
    test.slow();
    test.skip(
      browserName !== "chromium",
      "Clipboard assertions run on the Chromium projects only",
    );

    await page.goto("/dashboard");
    await expect(
      page.getByRole("banner").getByRole("button", { name: creator.name }),
    ).toBeVisible();

    await tabTo(
      page,
      page.getByRole("banner").getByRole("link", { name: "New poll" }),
    );
    await expectVisibleFocusIndicator(page, "New poll");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/polls/new");
    await expect(
      page.getByRole("heading", { level: 1, name: "New poll" }),
    ).toBeVisible();

    for (const [field, value] of [
      ["What are you deciding?", "Keyboard-only poll"],
      ["Option 1", "Alpha"],
      ["Option 2", "Beta"],
    ] as const) {
      await tabTo(
        page,
        page.getByRole("textbox", { name: field, exact: true }),
      );
      await expectVisibleFocusIndicator(page, field);
      await page.keyboard.type(value);
    }

    await tabTo(page, page.getByRole("button", { name: "Create poll" }));
    await expectVisibleFocusIndicator(page, "Create poll");
    await page.keyboard.press("Enter");

    await expect(page.getByText("Poll created")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Keyboard-only poll" }),
    ).toBeVisible();

    await tabTo(page, page.getByRole("button", { name: "Copy link" }));
    await expectVisibleFocusIndicator(page, "Copy link");
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("status").filter({ hasText: "Link copied" }),
    ).toBeVisible();
  });
});
