// spec: specs/06-live-race.md § 5.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("No attribution while open (creator)", () => {
  test("Creator view never shows who voted for what", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: ["Ada", "Kai"] },
        { label: "Ramen", votes: ["Noor"] },
        { label: "Burgers", votes: [] },
      ],
    });

    await page.goto(poll.creatorPath);

    await expect(
      page.getByText(/3 of your crew voted · last one/),
    ).toBeVisible();

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("Ada");
    expect(bodyText).not.toContain("Kai");
    expect(bodyText).not.toContain("Noor");

    const ariaLabels = await page
      .locator("[aria-label]")
      .evaluateAll((els) =>
        els.map((el) => el.getAttribute("aria-label") ?? ""),
      );
    for (const label of ariaLabels) {
      expect(label).not.toContain("Ada");
      expect(label).not.toContain("Kai");
      expect(label).not.toContain("Noor");
    }

    const titles = await page
      .locator("[title]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("title") ?? ""));
    for (const t of titles) {
      expect(t).not.toContain("Ada");
      expect(t).not.toContain("Kai");
      expect(t).not.toContain("Noor");
    }

    const alts = await page
      .locator("[alt]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("alt") ?? ""));
    for (const alt of alts) {
      expect(alt).not.toContain("Ada");
      expect(alt).not.toContain("Kai");
      expect(alt).not.toContain("Noor");
    }

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    await leaderCard.hover();
    await expect(page.getByRole("tooltip")).toHaveCount(0);

    const packRegion = page.getByRole("region", { name: "Other options" });
    const packItems = packRegion.getByRole("listitem");
    const packCount = await packItems.count();
    for (let i = 0; i < packCount; i++) {
      await packItems.nth(i).hover();
      await expect(page.getByRole("tooltip")).toHaveCount(0);
    }

    const bodyTextAfterHover = await page.locator("body").innerText();
    expect(bodyTextAfterHover).not.toContain("Ada");
    expect(bodyTextAfterHover).not.toContain("Kai");
    expect(bodyTextAfterHover).not.toContain("Noor");
  });
});
