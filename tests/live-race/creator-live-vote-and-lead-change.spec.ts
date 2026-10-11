// spec: specs/06-live-race.md § 8.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Live updates and announcements", () => {
  test("A new vote reaches an open creator view without reload and reorders rows", async ({
    page,
    context,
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

    await page.clock.install();
    await page.goto(poll.creatorPath);

    await page.evaluate(() => {
      (window as Window & { __marker?: number }).__marker = 1;
    });

    const tab2 = await context.newPage();
    await tab2.goto(poll.votePath);
    await tab2.getByRole("textbox", { name: "Your name" }).fill("Zed");
    await tab2
      .getByRole("radiogroup", { name: "Pick a face" })
      .getByRole("radio", { name: "Face 1" })
      .check();
    await tab2
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Peach" })
      .check();
    await tab2
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "Pepperoni" })
      .check();
    await tab2.getByRole("button", { name: /cast my vote/i }).click();
    const dialog1 = tab2.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog1).toBeVisible();
    await dialog1.getByRole("button", { name: "Yes, cast it" }).click();
    await expect(tab2.getByText(/vote counted/i)).toBeVisible();

    await page.clock.runFor(5000);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });

    await expect(leaderCard.getByText("Tied for the lead")).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Pepperoni" }),
    ).toBeVisible();
    await expect(
      page.getByText("7 votes in \u2014 it\u2019s a dead heat"),
    ).toBeVisible();
    await expect(
      leaderCard.getByText("Tied at 3 votes each · 43% each of 7 votes"),
    ).toBeVisible();

    const marker = await page.evaluate(
      () => (window as Window & { __marker?: number }).__marker,
    );
    expect(marker).toBe(1);

    await tab2.evaluate(() => localStorage.clear());
    await tab2.reload();
    await tab2.getByRole("textbox", { name: "Your name" }).fill("Quinn");
    await tab2
      .getByRole("radiogroup", { name: "Pick a face" })
      .getByRole("radio", { name: "Face 1" })
      .check();
    await tab2
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Peach" })
      .check();
    await tab2
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "Pepperoni" })
      .check();
    await tab2.getByRole("button", { name: /cast my vote/i }).click();
    const dialog2 = tab2.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog2).toBeVisible();
    await dialog2.getByRole("button", { name: "Yes, cast it" }).click();
    await expect(tab2.getByText(/vote counted/i)).toBeVisible();
    await tab2.close();

    await page.clock.runFor(5000);

    await expect(leaderCard.getByText("In the lead")).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Pepperoni" }),
    ).toBeVisible();
    await expect(leaderCard.getByText("50%")).toBeVisible();
    await expect(
      leaderCard.getByText("4 of 8 votes · ahead by 1"),
    ).toBeVisible();

    const packItems = packRegion.getByRole("listitem");
    const firstItem = packItems.nth(0);
    await expect(firstItem.getByText("Detroit-style")).toBeVisible();
    await expect(firstItem.getByText("38%")).toBeVisible();
    await expect(firstItem.getByText("3 votes")).toBeVisible();
    const detroitBarWidth = await firstItem
      .locator("[data-bar]")
      .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
    expect(detroitBarWidth).toBeCloseTo(75, 1);

    const secondItem = packItems.nth(1);
    await expect(secondItem.getByText("Margherita")).toBeVisible();
    await expect(secondItem.getByText("13%")).toBeVisible();
    await expect(secondItem.getByText("1 vote")).toBeVisible();
    const margheritaBarWidth = await secondItem
      .locator("[data-bar]")
      .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
    expect(margheritaBarWidth).toBeCloseTo(25, 1);

    await expect(
      page.getByText(/8 of your crew voted · last one/),
    ).toBeVisible();
  });
});
