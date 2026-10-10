// spec: specs/03-create-and-share.md § 5.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Share step", () => {
  test.fixme("[KNOWN GAP] Clipboard failure on the share step announces nothing", async ({
    page,
    creator: _creator,
  }) => {
    // B17: Share step is silent when the clipboard write fails.
    // Sets an empty status. Every other Copy action in the app announces a fallback message.

    // 1. Before creating, override navigator.clipboard.writeText to reject.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: () => Promise.reject(new Error("Clipboard denied")),
          readText: () => Promise.reject(new Error("Clipboard denied")),
        },
        writable: true,
        configurable: true,
      });
    });

    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Clipboard fail test");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    await page.getByRole("button", { name: "Create poll" }).click();
    await expect(page.getByText("Poll created")).toBeVisible();

    await page.getByRole("button", { name: "Copy link" }).click();

    // Spec expectation (fails today):
    // expect: A fallback message is announced (as other Copy actions in the app do)
    await expect(page.getByRole("status")).not.toHaveText("");

    // Known gap (what the app actually does):
    // The role="status" region stays empty and nothing else appears; no crash
  });
});
