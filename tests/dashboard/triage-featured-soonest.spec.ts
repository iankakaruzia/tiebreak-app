// spec: specs/02-dashboard.md § 2.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Triage", () => {
  test("Needs you features the poll closing soonest, not newest or most voted", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: 'Soon' seeded first (closes in 1h, 0 votes), 'Mid' (5h, 3 votes),
    // 'Late' seeded last (2 days, 9 votes).
    const soon = await seedPoll({
      creatorId: creator.id,
      title: "Soon",
      closesInMs: HOUR,
      options: ["A", "B", "C"],
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Mid",
      closesInMs: 5 * HOUR,
      options: [
        { label: "A", votes: 2 },
        { label: "B", votes: 1 },
      ],
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Late",
      closesInMs: 2 * DAY,
      options: [
        { label: "A", votes: 5 },
        { label: "B", votes: 4 },
      ],
    });

    await page.goto("/dashboard");

    const needsYou = page.getByRole("region", { name: "Needs you" });

    // expect: Region labelled 'Needs you' contains an article with heading 'Soon'
    await expect(needsYou.getByRole("heading", { name: "Soon" })).toBeVisible();

    // expect: That article shows an 'Open' pill and a 'Closing soonest' pill
    const featuredArticle = needsYou.getByRole("article");
    await expect(featuredArticle.getByText("Open")).toBeVisible();
    await expect(featuredArticle.getByText("Closing soonest")).toBeVisible();

    // expect: 'Soon' is not repeated under 'Still open'
    const stillOpen = page.getByRole("region", { name: "Still open" });
    await expect(stillOpen.getByRole("heading", { name: "Soon" })).toHaveCount(
      0,
    );

    // expect: Link 'View live results' has href /polls/<Soon id>
    await expect(
      needsYou.getByRole("link", { name: "View live results" }),
    ).toHaveAttribute("href", `/polls/${soon.id}`);

    // expect: 'Late' and 'Mid' are not in the Needs you region
    await expect(needsYou.getByRole("heading", { name: "Late" })).toHaveCount(
      0,
    );
    await expect(needsYou.getByRole("heading", { name: "Mid" })).toHaveCount(0);
  });
});
