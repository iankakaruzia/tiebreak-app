// spec: specs/06-live-race.md § 8.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Live updates and announcements", () => {
  test("The race announces meaningful changes through one polite live region, at most once per 20 seconds", async ({
    page,
    browser,
    creator,
    seedPoll,
  }) => {
    test.fixme(
      true,
      "B40: A single simulated live vote can be announced as an extra vote",
    );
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

    const announcers = page.locator("p[aria-live='polite']");
    await expect(announcers).toHaveCount(1);

    const announcer = announcers.first();
    await expect(announcer).toHaveText("");

    await page.evaluate(() => {
      const el = document.querySelector("p[aria-live='polite']");
      if (!el) throw new Error("No polite live region found");
      (
        window as Window & { __announcerChanges?: string[] }
      ).__announcerChanges = [];
      const obs = new MutationObserver(() => {
        const text = el.textContent ?? "";
        (
          window as Window & { __announcerChanges?: string[] }
        ).__announcerChanges?.push(text);
      });
      obs.observe(el, { childList: true, characterData: true, subtree: true });
    });

    const castVote = async (optionLabel: string) => {
      const voterContext = await browser.newContext();
      try {
        const voterPage = await voterContext.newPage();
        await voterPage.goto(poll.votePath);
        await voterPage
          .getByRole("textbox", { name: "Your name" })
          .fill("Voter");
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
          .getByRole("radio", { name: optionLabel })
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
    };

    await castVote("Detroit-style");
    await page.clock.runFor(5000);

    await expect(announcer).toHaveText(
      "Detroit-style leads with 4 of 7 votes, ahead by 2.",
    );

    await castVote("Margherita");
    const margheritaRefresh = page.waitForResponse((r) =>
      r.url().includes("polls.getCreatorPoll"),
    );
    await page.clock.runFor(5000);
    await margheritaRefresh;

    await expect(announcer).toHaveText(
      "Detroit-style leads with 4 of 7 votes, ahead by 2.",
    );

    await castVote("Pepperoni");
    const pepperoniRefresh = page.waitForResponse((r) =>
      r.url().includes("polls.getCreatorPoll"),
    );
    await page.clock.runFor(5000);
    await pepperoniRefresh;

    await expect(announcer).toHaveText(
      "Detroit-style leads with 4 of 7 votes, ahead by 2.",
    );

    await page.clock.runFor(5000);

    await expect(announcer).toHaveText(
      "Detroit-style leads with 4 of 9 votes, ahead by 1.",
    );

    const changes = await page.evaluate(
      () =>
        (window as Window & { __announcerChanges?: string[] })
          .__announcerChanges ?? [],
    );
    expect(changes.length).toBe(2);
  });
});
