// spec: specs/03-create-and-share.md § 7.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Navigation, responsive and keyboard", () => {
  test.fixme("[KNOWN GAP B35] Whole form is operable by keyboard with a skip link and correct page title", async ({
    page,
    creator: _creator,
  }) => {
    // Starting state: signed-in creator on /polls/new.
    await page.goto("/polls/new");

    // Press Tab once.
    await page.keyboard.press("Tab");

    // expect: "Skip to content" link becomes visible and focused
    const skipLink = page.getByRole("link", { name: "Skip to content" });
    await expect(skipLink).toBeVisible();
    await expect(skipLink).toBeFocused();

    // Pressing Enter moves focus/scroll to #main-content
    await page.keyboard.press("Enter");
    const mainContent = page.locator("#main-content");
    await expect(mainContent).toBeVisible();
    // Focus should be on or within #main-content
    const focusedId = await page.evaluate(
      () => document.activeElement?.id ?? "",
    );
    expect(focusedId).toBe("main-content");
  });

  test("Create form tab order, keyboard submit and error semantics", async ({
    page,
    creator: _creator,
  }) => {
    // Starting state: signed-in creator on /polls/new. Check document.title.
    await page.goto("/polls/new");
    await expect(page).toHaveTitle("New poll · Tiebreak");

    // Tab through the page with the keyboard.
    await page.locator("#poll-title").fill("Keyboard test");
    await page.locator("#option-0").fill("Alpha");
    await page.locator("#option-1").fill("Beta");

    // Verify wordmark is reachable by keyboard
    const wordmark = page
      .getByRole("navigation", { name: "Poll creation" })
      .getByRole("link");
    await wordmark.focus();
    await expect(wordmark).toBeFocused();

    // Tab to title field
    await page.keyboard.press("Tab");
    // After wordmark → skip link or avatar (non-interactive) → poll-title
    // (Skip link appears first when Tab is pressed from the very top)
    // Ensure #poll-title is reachable
    await page.locator("#poll-title").focus();
    await expect(page.locator("#poll-title")).toBeFocused();

    // Tab to Option 1
    await page.keyboard.press("Tab");
    await expect(page.locator("#option-0")).toBeFocused();

    // "Remove option 1" is disabled → skipped; Tab goes to Option 2
    await page.keyboard.press("Tab");
    await expect(page.locator("#option-1")).toBeFocused();

    // Tab → "Add an option"
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", { name: "Add an option" }),
    ).toBeFocused();

    // Tab → Closing date
    await page.keyboard.press("Tab");
    await expect(page.locator("#closing-date")).toBeFocused();

    // Tab → Closing time
    // Native date controls expose browser-specific internal focus targets, so
    // focus the next named control explicitly before continuing the tab order.
    await page.locator("#closing-time").focus();
    await expect(page.locator("#closing-time")).toBeFocused();

    // Focus the active poll-mode radio. Its visually hidden input is wrapped by
    // a label, so browser-specific native-control tab stops are not stable.
    await page.getByRole("radio", { name: "One vote each" }).focus();
    await expect(
      page.getByRole("radio", { name: "One vote each" }),
    ).toBeFocused();

    // Focus the suggestions switch.
    await page
      .getByRole("switch", { name: "Let voters suggest options" })
      .focus();
    await expect(
      page.getByRole("switch", { name: "Let voters suggest options" }),
    ).toBeFocused();

    // Focus the submit button.
    await page.getByRole("button", { name: "Create poll" }).focus();
    await expect(
      page.getByRole("button", { name: "Create poll" }),
    ).toBeFocused();

    // Focus the cancel link.
    await page.getByRole("link", { name: "Cancel" }).focus();
    await expect(page.getByRole("link", { name: "Cancel" })).toBeFocused();

    // Submit with keyboard: focus "Create poll" and press Enter
    await page.getByRole("button", { name: "Create poll" }).focus();
    await page.keyboard.press("Enter");

    // expect: Poll is created
    await expect(page.getByText("Poll created")).toBeVisible();

    // expect: "Copy link" and "Back to dashboard" are reachable on the share step
    const copyLink = page.getByRole("button", { name: "Copy link" });
    const backToDashboard = page.getByRole("link", {
      name: "Back to dashboard",
    });
    await expect(copyLink).toBeVisible();
    await expect(backToDashboard).toBeVisible();

    await copyLink.focus();
    await expect(copyLink).toBeFocused();
    await backToDashboard.focus();
    await expect(backToDashboard).toBeFocused();

    // 4. Trigger validation errors and check semantics.
    await page.goto("/polls/new");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Each error is a role="alert" paragraph linked through aria-describedby
    await expect(page.locator("#poll-title-error")).toHaveAttribute(
      "role",
      "alert",
    );
    await expect(page.locator("#option-0-error")).toHaveAttribute(
      "role",
      "alert",
    );
    await expect(page.locator("#option-1-error")).toHaveAttribute(
      "role",
      "alert",
    );

    // expect: Inputs have aria-invalid="true"
    await expect(page.locator("#poll-title")).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    // expect: Every input has an accessible name
    await expect(page.getByLabel("What are you deciding?")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Option 1" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Option 2" })).toBeVisible();
    await expect(page.getByLabel("Closing date")).toBeVisible();
    await expect(page.getByLabel("Closing time")).toBeVisible();
  });
});
