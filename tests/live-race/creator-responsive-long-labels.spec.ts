// spec: specs/06-live-race.md § 9.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const LONG_LABEL_1 =
  "Detroit-style deep dish with roasted garlic, caramelised onions and extra-sharp provolone";
const LONG_LABEL_2 =
  "Pepperoni with hot honey, pickled jalapeños and a drizzle of ranch on the side";
const LONG_POLL_TITLE =
  "Where are we eating tonight? Need to decide soon before everyone goes home from the offic";

test.describe("Responsive and motion (creator)", () => {
  test("Creator view has no horizontal scroll at 320px and 1280px and wraps long labels", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: LONG_POLL_TITLE,
      options: [
        { label: LONG_LABEL_1, votes: 5, suggestedBy: "Priya" },
        { label: LONG_LABEL_2, votes: 3 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(poll.creatorPath);

    const scrollWidth320 = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    const innerWidth320 = await page.evaluate(() => window.innerWidth);
    expect(scrollWidth320).toBeLessThanOrEqual(innerWidth320);

    const allTextEls = await page.locator("h2, h3, [data-label], li").all();
    for (const el of allTextEls) {
      const overflow = await el.evaluate((node) => ({
        scrollWidth: (node as HTMLElement).scrollWidth,
        clientWidth: (node as HTMLElement).clientWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(
        overflow.clientWidth + 2,
      );
    }

    const percentEls = await page.locator("text=/\\d+%/").all();
    for (const el of percentEls) {
      const box = await el.boundingBox();
      if (box) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(320 + 2);
      }
    }

    const shareRegion = page.getByRole("region", { name: "Share" });
    await expect(
      shareRegion.getByRole("button", { name: /copy link/i }),
    ).toBeVisible();
    await expect(
      shareRegion.getByRole("button", { name: "End voting" }),
    ).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.reload();

    const scrollWidth1280 = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    const innerWidth1280 = await page.evaluate(() => window.innerWidth);
    expect(scrollWidth1280).toBeLessThanOrEqual(innerWidth1280);

    const packItems = page
      .getByRole("region", { name: "Other options" })
      .getByRole("listitem");
    const packCount = await packItems.count();
    if (packCount > 0) {
      const firstBar = packItems.nth(0).locator("[data-bar]");
      await expect(firstBar).toBeVisible();
      const barBox = await firstBar.boundingBox();
      if (barBox) {
        expect(barBox.width).toBeGreaterThan(50);
      }
    }

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const percentBox = await leaderCard.getByText(/\d+%/).first().boundingBox();
    const headingBox = await leaderCard
      .getByRole("heading")
      .first()
      .boundingBox();
    if (percentBox && headingBox) {
      const xOverlap =
        percentBox.x < headingBox.x + headingBox.width &&
        percentBox.x + percentBox.width > headingBox.x;
      const yOverlap =
        percentBox.y < headingBox.y + headingBox.height &&
        percentBox.y + percentBox.height > headingBox.y;
      expect(xOverlap && yOverlap).toBe(false);
    }
  });
});
