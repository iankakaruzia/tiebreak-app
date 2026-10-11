// spec: specs/06-live-race.md § 8.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Live updates and announcements", () => {
  test("Live refresh leaves focus, scroll position and numeral layout alone", async ({
    page,
    browser,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Pizza night: what are we ordering?",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.setViewportSize({ width: 1280, height: 400 });
    await page.clock.install();
    await page.goto(poll.creatorPath);

    const shareRegion = page.getByRole("region", { name: "Share" });
    const copyLinkButton = shareRegion.getByRole("button", {
      name: /copy link/i,
    });
    await copyLinkButton.focus();
    await expect(copyLinkButton).toBeFocused();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBeGreaterThan(0);

    const leaderPercentage = page
      .getByRole("region", { name: "Leading option" })
      .getByText("50%");
    const initialBox = await leaderPercentage.boundingBox();
    expect(initialBox).not.toBeNull();

    const voterContext = await browser.newContext();
    try {
      const voterPage = await voterContext.newPage();
      await voterPage.goto(poll.votePath);
      await voterPage.getByRole("textbox", { name: "Your name" }).fill("Zed");
      await voterPage
        .getByRole("radiogroup", { name: "Pick a face" })
        .getByRole("radio", { name: "Face 1" })
        .check();
      await voterPage
        .getByRole("radiogroup", { name: "Pick a colour" })
        .getByRole("radio", { name: "Peach" })
        .check();
      await voterPage
        .getByRole("group", { name: "Pick one" })
        .getByRole("radio", { name: "Detroit-style" })
        .check();
      await voterPage.getByRole("button", { name: /cast my vote/i }).click();
      const dialog = voterPage.getByRole("dialog", {
        name: /lock in your vote/i,
      });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Yes, cast it" }).click();
      await expect(voterPage.getByText(/vote counted/i)).toBeVisible();
    } finally {
      await voterContext.close();
    }

    await page.clock.runFor(5000);

    await expect(page.getByText("7 votes in")).toBeVisible();
    await expect(page.getByText("57%")).toBeVisible();
    await expect(page.getByText("4 of 7 votes · ahead by 2")).toBeVisible();

    await expect(copyLinkButton).toBeFocused();

    const scrollYAfter = await page.evaluate(() => window.scrollY);
    expect(scrollYAfter).toBeCloseTo(scrollY, -1);

    const percentageFontVariant = await page
      .getByRole("region", { name: "Leading option" })
      .getByText("57%")
      .evaluate((el) => window.getComputedStyle(el).fontVariantNumeric);
    expect(percentageFontVariant).toContain("tabular-nums");

    const updatedBox = await page
      .getByRole("region", { name: "Leading option" })
      .getByText("57%")
      .boundingBox();
    if (initialBox && updatedBox) {
      expect(Math.abs(updatedBox.x - initialBox.x)).toBeLessThan(5);
    }
  });
});
