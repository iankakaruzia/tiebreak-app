// spec: specs/03-create-and-share.md § 5.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Share step", () => {
  test("Share URL uses the real origin and is truncated with a title tooltip", async ({
    page,
    creator: _creator,
    context,
    baseURL,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Create a poll.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Share me");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    await page.getByRole("button", { name: "Create poll" }).click();

    await expect(page.getByText("Poll created")).toBeVisible();

    // expect: Element data-testid="poll-share-url" uses the configured origin and /p/<uuid> path
    const shareUrlEl = page.getByTestId("poll-share-url");
    await expect(shareUrlEl).toBeVisible();
    const urlText = await shareUrlEl.textContent();
    if (!urlText) {
      throw new Error("Expected the share URL to be present");
    }
    const origin = new URL(baseURL ?? "http://localhost:3101").origin;
    expect(urlText.startsWith(`${origin}/p/`)).toBe(true);
    expect(new URL(urlText).pathname).toMatch(/^\/p\/[0-9a-f-]{36}$/);

    // expect: Its title attribute equals the full URL
    const titleAttr = await shareUrlEl.getAttribute("title");
    expect(titleAttr).toBe(urlText);

    // expect: CSS truncation (text-overflow: ellipsis)
    const overflow = await shareUrlEl.evaluate(
      (el) => getComputedStyle(el).textOverflow,
    );
    expect(overflow).toBe("ellipsis");

    // 2. Open the URL in a new tab of the creator context.
    const newPage = await context.newPage();
    try {
      await newPage.goto(urlText);

      // expect: The vote page for that poll loads with heading "Share me"
      await expect(
        newPage.getByRole("heading", { name: "Share me" }),
      ).toBeVisible();
    } finally {
      await newPage.close();
    }
  });
});
