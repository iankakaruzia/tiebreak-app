// spec: specs/02-dashboard.md § 4.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Navigation", () => {
  test("View live results and open-card titles go to the creator poll page", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 2 open polls closing in 1h and 5h.
    const soon = await seedPoll({
      creatorId: creator.id,
      title: "Soonest Poll",
      closesInMs: HOUR,
    });
    const second = await seedPoll({
      creatorId: creator.id,
      title: "Second Poll",
      closesInMs: 5 * HOUR,
    });

    await page.goto("/dashboard");

    // Click 'View live results' in the Needs you card.
    await page
      .getByRole("region", { name: "Needs you" })
      .getByRole("link", { name: "View live results" })
      .click();

    // expect: URL is /polls/<soonest poll id>
    await expect(page).toHaveURL(new RegExp(`/polls/${soon.id}$`));

    // Go back and click the title link of the card under 'Still open'.
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard$/);

    const stillOpenCard = page
      .getByRole("region", { name: "Still open" })
      .getByRole("link", { name: second.title });
    await stillOpenCard.click();

    // expect: URL is /polls/<second poll id>
    await expect(page).toHaveURL(new RegExp(`/polls/${second.id}$`));
  });
});
