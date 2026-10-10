// spec: specs/03-create-and-share.md § 2.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Options list", () => {
  test("Created poll keeps the entered option order", async ({
    page,
    creator: _creator,
    browser,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new.
    // Enter title "Order check" and options "Zebra", "Apple", then add a third "Mango". Create the poll.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Order check");
    await page.locator("#option-0").fill("Zebra");
    await page.locator("#option-1").fill("Apple");
    await page.getByRole("button", { name: "Add an option" }).click();
    await page.locator("#option-2").fill("Mango");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Share step is shown
    await expect(page.getByText("Poll created")).toBeVisible();

    const shareUrlEl = page.getByTestId("poll-share-url");
    await expect(shareUrlEl).toBeVisible();
    const shareUrl = await shareUrlEl.textContent();
    if (!shareUrl) {
      throw new Error("Expected the share URL to be present");
    }

    // 2. Open the share URL in a new signed-out browser context.
    const signedOutCtx = await browser.newContext();
    try {
      const signedOutPage = await signedOutCtx.newPage();
      await signedOutPage.goto(shareUrl);

      // expect: Vote page shows the title and, under "Pick one", options in order Zebra, Apple, Mango
      await expect(
        signedOutPage.getByRole("heading", { name: "Order check" }),
      ).toBeVisible();

      const texts = await signedOutPage
        .getByRole("radio")
        // evaluateAll runs in-browser where Elements have .closest()
        // biome-ignore lint/suspicious/noExplicitAny: browser DOM
        .evaluateAll((els: any[]) =>
          // biome-ignore lint/suspicious/noExplicitAny: browser DOM
          els.map((el: any) => {
            // biome-ignore lint/suspicious/noExplicitAny: browser DOM
            const label: any = el.closest("label");
            return (
              (label?.textContent as string | null | undefined)?.trim() ?? ""
            );
          }),
        );

      const nonEmpty = texts.filter(Boolean);
      expect(nonEmpty[0]).toContain("Zebra");
      expect(nonEmpty[1]).toContain("Apple");
      expect(nonEmpty[2]).toContain("Mango");
    } finally {
      await signedOutCtx.close();
    }
  });
});
