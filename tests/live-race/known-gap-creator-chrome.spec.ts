// spec: specs/06-live-race.md § 11.1
// seed: tests/seed.spec.ts
// bug: B24

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme("[KNOWN GAP] Creator race page uses the designed chrome with a skip link and way back to the dashboard", async ({
    page,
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

    await page.goto(poll.creatorPath);

    await page.keyboard.press("Tab");

    await expect(
      page.getByRole("link", { name: /skip to content/i }),
    ).toBeFocused();

    const banner = page.getByRole("banner");
    await expect(banner).toBeVisible();
    await expect(
      banner.getByRole("link", { name: /tiebreak home/i }),
    ).toBeVisible();

    const nav = page.getByRole("navigation");
    await expect(
      nav.getByRole("link", { name: /dashboard|my polls/i }),
    ).toBeVisible();

    const navLinks = await nav.getByRole("link").all();
    for (const link of navLinks) {
      const label = await link.textContent();
      expect(label).not.toBe("Home");
    }
  });
});
