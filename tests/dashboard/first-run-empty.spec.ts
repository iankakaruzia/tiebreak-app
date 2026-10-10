// spec: specs/02-dashboard.md § 1.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("First run", () => {
  test("Empty dashboard shows designed first-run experience", async ({
    page,
    creator,
    isMobile,
  }) => {
    // Fixture: creator owns 0 polls. Go to /dashboard.
    await page.goto("/dashboard");

    // expect: Heading level 1 'Call it for the crew.' is visible
    await expect(
      page.getByRole("heading", { level: 1, name: "Call it for the crew." }),
    ).toBeVisible();

    // expect: Eyebrow text "Casey Tester's polls" is visible
    await expect(page.getByText(`${creator.name}'s polls`)).toBeVisible();

    // expect: Tagline text is visible
    await expect(
      page.getByText(
        "Ask a question, share one link, watch the votes land live. Nobody sees who backed what until you close it.",
      ),
    ).toBeVisible();

    // expect: Exactly one 'New poll' link inside main (header also has a 'New poll' link outside main)
    await expect(
      page.getByRole("main").getByRole("link", { name: "New poll" }),
    ).toHaveCount(1);

    // expect: 'Takes about a minute' is visible
    await expect(page.getByText("Takes about a minute")).toBeVisible();

    // expect: An ordered list has 3 items
    const list = page.getByRole("list").first();
    const items = list.getByRole("listitem");
    await expect(items).toHaveCount(3);
    await expect(items.nth(0)).toContainText(
      "Write the question and a few options",
    );
    await expect(items.nth(1)).toContainText(
      "Send the link — no accounts, no app",
    );
    await expect(items.nth(2)).toContainText(
      "Close it when you're ready and the board opens up",
    );

    // expect: No 'Needs you', 'Still open' or 'Settled' headings
    await expect(page.getByRole("heading", { name: "Needs you" })).toHaveCount(
      0,
    );
    await expect(page.getByRole("heading", { name: "Still open" })).toHaveCount(
      0,
    );
    await expect(page.getByRole("heading", { name: "Settled" })).toHaveCount(0);

    // expect: No 'N open · M settled' counts line
    await expect(page.getByText(/\d+ open · \d+ settled/)).toHaveCount(0);

    // expect: No article elements and no 'Closing soonest' text
    await expect(page.getByRole("article")).toHaveCount(0);
    await expect(page.getByText("Closing soonest")).toHaveCount(0);

    // expect: Header nav 'Dashboard' still shows 'My polls' and 'Closed'
    const nav = page.getByRole("navigation", { name: "Dashboard" });
    if (isMobile) {
      await expect(nav).toBeHidden();
    } else {
      await expect(nav.getByRole("link", { name: "My polls" })).toBeVisible();
      await expect(nav.getByRole("link", { name: "Closed" })).toBeVisible();
    }
  });
});
