// spec: specs/03-create-and-share.md § 1.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Happy path", () => {
  test("Create a minimal poll with defaults and see the share step", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new.
    await page.goto("/polls/new");

    // expect: page title is "New poll · Tiebreak" and h1 is "New poll"
    await expect(page).toHaveTitle("New poll · Tiebreak");
    await expect(
      page.getByRole("heading", { level: 1, name: "New poll" }),
    ).toBeVisible();

    // expect: Closing date field holds tomorrow's date and Closing time holds 19:00
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().slice(0, 10);
    await expect(page.locator("#closing-date")).toHaveValue(tomorrowStr);
    await expect(page.locator("#closing-time")).toHaveValue("19:00");

    // expect: "One vote each" radio is checked and suggestions switch has aria-checked="true"
    await expect(
      page.getByRole("radio", { name: "One vote each" }),
    ).toBeChecked();
    await expect(
      page.getByRole("switch", { name: "Let voters suggest options" }),
    ).toHaveAttribute("aria-checked", "true");

    // 2. Fill fields and click Create poll.
    await page.locator("#poll-title").fill("Where are we eating on Friday?");
    await page.locator("#option-0").fill("Tacos");
    await page.locator("#option-1").fill("Ramen");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Share step: badge "Poll created", h1 with title, "Paste this into the chat."
    await expect(page.getByText("Poll created")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Where are we eating on Friday?",
      }),
    ).toBeVisible();
    await expect(page.getByText("Paste this into the chat.")).toBeVisible();

    // expect: The share URL matches http://localhost:3101/p/<uuid>
    const shareUrl = page.getByTestId("poll-share-url");
    await expect(shareUrl).toBeVisible();
    const urlText = await shareUrl.textContent();
    expect(urlText).toMatch(/^http:\/\/localhost:3101\/p\/[0-9a-f-]{36}$/);

    // expect: Voting closes sentence with 7:00 PM (19:00 local)
    await expect(
      page.getByText(
        /Voting closes .+ at 7:00 PM\. Anyone with the link can vote/,
      ),
    ).toBeVisible();

    // expect: "Back to dashboard" link and "Copy link" button visible; role="status" is empty
    await expect(
      page.getByRole("link", { name: "Back to dashboard" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("");

    // 3. Click "Back to dashboard".
    await page.getByRole("link", { name: "Back to dashboard" }).click();

    // expect: URL becomes /dashboard and the new poll is listed
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: "Where are we eating on Friday?" }),
    ).toBeVisible();
  });
});
