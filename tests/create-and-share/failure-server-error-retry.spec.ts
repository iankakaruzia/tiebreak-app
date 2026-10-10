// spec: specs/03-create-and-share.md § 6.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Failure and server enforcement", () => {
  test("Server failure shows an alert, keeps the values and Try again resubmits", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Route polls.create to return 500. Fill title "Retry me", options A, B and click "Create poll".
    let createCallCount = 0;
    await page.route("**/api/trpc/polls.create**", async (route) => {
      createCallCount++;
      if (createCallCount === 1) {
        // First call: simulate server error
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify([
            {
              error: {
                json: {
                  message: "Internal server error",
                  code: -32603,
                  data: { code: "INTERNAL_SERVER_ERROR", httpStatus: 500 },
                },
              },
            },
          ]),
        });
      } else {
        // Subsequent calls: pass through
        await route.continue();
      }
    });

    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Retry me");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");

    // Store closing date/time for later comparison
    const closingDate = await page.locator("#closing-date").inputValue();
    const closingTime = await page.locator("#closing-time").inputValue();

    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Alert "Poll creation failed" with text "Could not create your poll. Try again." and a "Try again" button
    const errorAlert = page.getByRole("alert", {
      name: "Poll creation failed",
    });
    await expect(errorAlert).toBeVisible();
    await expect(
      errorAlert.getByText("Could not create your poll. Try again."),
    ).toBeVisible();
    await expect(
      errorAlert.getByRole("button", { name: "Try again" }),
    ).toBeVisible();

    // expect: Form remains with original values
    await expect(page.locator("#poll-title")).toHaveValue("Retry me");
    await expect(page.locator("#option-0")).toHaveValue("A");
    await expect(page.locator("#option-1")).toHaveValue("B");
    await expect(page.locator("#closing-date")).toHaveValue(closingDate);
    await expect(page.locator("#closing-time")).toHaveValue(closingTime);
    await expect(
      page.getByRole("button", { name: "Create poll" }),
    ).toBeEnabled();

    // 2. Click "Try again" (route override removed — second call passes through).
    await errorAlert.getByRole("button", { name: "Try again" }).click();

    // expect: Share step "Poll created" appears with title "Retry me"
    await expect(page.getByText("Poll created")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Retry me" }),
    ).toBeVisible();

    // expect: Exactly two create requests were made
    expect(createCallCount).toBe(2);
  });
});
