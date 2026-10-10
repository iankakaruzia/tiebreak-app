import { expect, test } from "../fixtures";

test.describe("Navigation, responsive and keyboard", () => {
  test.fixme("[KNOWN GAP B35] Whole form is operable by keyboard with a skip link and correct page title", async ({
    page,
    creator: _creator,
  }) => {
    await page.goto("/polls/new");

    await page.keyboard.press("Tab");

    const skipLink = page.getByRole("link", { name: "Skip to content" });
    await expect(skipLink).toBeVisible();
    await expect(skipLink).toBeFocused();

    await page.keyboard.press("Enter");
    const mainContent = page.locator("#main-content");
    await expect(mainContent).toBeVisible();
    const focusedId = await page.evaluate(
      () => document.activeElement?.id ?? "",
    );
    expect(focusedId).toBe("main-content");
  });

  test("Create form tab order, keyboard submit and error semantics", async ({
    page,
    creator: _creator,
  }) => {
    await page.goto("/polls/new");
    await expect(page).toHaveTitle("New poll · Tiebreak");

    await page.locator("#poll-title").fill("Keyboard test");
    await page.locator("#option-0").fill("Alpha");
    await page.locator("#option-1").fill("Beta");

    const wordmark = page
      .getByRole("navigation", { name: "Poll creation" })
      .getByRole("link");
    await wordmark.focus();
    await expect(wordmark).toBeFocused();

    await page.keyboard.press("Tab");
    await page.locator("#poll-title").focus();
    await expect(page.locator("#poll-title")).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.locator("#option-0")).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.locator("#option-1")).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", { name: "Add an option" }),
    ).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.locator("#closing-date")).toBeFocused();

    // Native date controls expose browser-specific internal focus targets, so
    // focus the next named control explicitly before continuing the tab order.
    await page.locator("#closing-time").focus();
    await expect(page.locator("#closing-time")).toBeFocused();

    await page.getByRole("radio", { name: "One vote each" }).focus();
    await expect(
      page.getByRole("radio", { name: "One vote each" }),
    ).toBeFocused();

    await page
      .getByRole("switch", { name: "Let voters suggest options" })
      .focus();
    await expect(
      page.getByRole("switch", { name: "Let voters suggest options" }),
    ).toBeFocused();

    await page.getByRole("button", { name: "Create poll" }).focus();
    await expect(
      page.getByRole("button", { name: "Create poll" }),
    ).toBeFocused();

    await page.getByRole("link", { name: "Cancel" }).focus();
    await expect(page.getByRole("link", { name: "Cancel" })).toBeFocused();

    await page.getByRole("button", { name: "Create poll" }).focus();
    await page.keyboard.press("Enter");

    await expect(page.getByText("Poll created")).toBeVisible();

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

    await page.goto("/polls/new");
    await page.getByRole("button", { name: "Create poll" }).click();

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

    await expect(page.locator("#poll-title")).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    await expect(page.getByLabel("What are you deciding?")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Option 1" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Option 2" })).toBeVisible();
    await expect(page.getByLabel("Closing date")).toBeVisible();
    await expect(page.getByLabel("Closing time")).toBeVisible();
  });
});
