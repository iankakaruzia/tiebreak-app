// spec: specs/06-live-race.md § 9.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Responsive and motion (creator)", () => {
  test("Reduced motion removes reorder and width animation", async ({
    page,
    browser,
    creator,
    seedPoll,
  }) => {
    test.fixme(
      true,
      "B39: Live race row reordering does not invoke Element.prototype.animate",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => {
      let count = 0;
      const win = window as Window & { __animateCallCount?: number };
      const proto = win.Element.prototype;
      const original = proto.animate;
      proto.animate = function (...args: Parameters<Element["animate"]>) {
        count++;
        win.__animateCallCount = count;
        return original.apply(this, args);
      };
      win.__animateCallCount = 0;
    });

    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 4 },
        { label: "Ramen", votes: 2 },
        { label: "Burgers", votes: 1 },
      ],
    });

    await page.clock.install();
    await page.goto(poll.creatorPath);

    const packRegion = page.getByRole("region", { name: "Other options" });
    const firstBar = packRegion.locator("[data-bar]").first();
    const barTransition = await firstBar.evaluate(
      (el) => window.getComputedStyle(el).transitionProperty,
    );
    expect(barTransition).toMatch(/none/i);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const firstTick = leaderCard.getByTestId("tally").locator("span").first();
    const tickTransition = await firstTick.evaluate(
      (el) => window.getComputedStyle(el).transitionProperty,
    );
    expect(tickTransition).toMatch(/none/i);

    const castVote = async (optionLabel: string) => {
      const voterCtx = await browser.newContext();
      try {
        const voterPage = await voterCtx.newPage();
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
        await voterCtx.close();
      }
    };

    await castVote("Burgers");
    const refresh1 = page.waitForResponse((r) =>
      r.url().includes("/api/trpc/polls.getCreatorPoll"),
    );
    await page.clock.runFor(5000);
    await refresh1;

    await castVote("Burgers");
    const refresh2 = page.waitForResponse((r) =>
      r.url().includes("/api/trpc/polls.getCreatorPoll"),
    );
    await page.clock.runFor(5000);
    await refresh2;

    const packItems = packRegion.getByRole("listitem");
    await expect(packItems.nth(0)).toContainText("Burgers");
    await expect(packItems.nth(0)).toContainText("3 votes");

    const burgersBarWidth = await packItems
      .nth(0)
      .locator("[data-bar]")
      .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
    expect(burgersBarWidth).toBeCloseTo(75, 1);

    const ramenBarWidth = await packItems
      .nth(1)
      .locator("[data-bar]")
      .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
    expect(ramenBarWidth).toBeCloseTo(50, 1);

    const animateCount = await page.evaluate(
      () =>
        (window as Window & { __animateCallCount?: number })
          .__animateCallCount ?? 0,
    );
    expect(animateCount).toBe(0);

    const runningAnimations = await page.evaluate(
      () =>
        document.getAnimations().filter((a) => a.playState === "running")
          .length,
    );
    expect(runningAnimations).toBe(0);

    await page.emulateMedia({ reducedMotion: "no-preference" });

    const poll2 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 4 },
        { label: "Ramen", votes: 2 },
        { label: "Burgers", votes: 1 },
      ],
    });

    await page.evaluate(() => {
      (window as Window & { __animateCallCount?: number }).__animateCallCount =
        0;
    });

    await page.goto(poll2.creatorPath);

    const pack2 = page.getByRole("region", { name: "Other options" });
    const firstBar2 = pack2.locator("[data-bar]").first();

    const barTransition2 = await firstBar2.evaluate(
      (el) => window.getComputedStyle(el).transitionProperty,
    );
    expect(barTransition2).not.toMatch(/^none$/i);

    await castVote("Burgers");
    const controlRefresh1 = page.waitForResponse((r) =>
      r.url().includes("/api/trpc/polls.getCreatorPoll"),
    );
    await page.clock.runFor(5000);
    await controlRefresh1;
    await castVote("Burgers");
    const controlRefresh2 = page.waitForResponse((r) =>
      r.url().includes("/api/trpc/polls.getCreatorPoll"),
    );
    await page.clock.runFor(5000);
    await controlRefresh2;

    const animateCount2 = await page.evaluate(
      () =>
        (window as Window & { __animateCallCount?: number })
          .__animateCallCount ?? 0,
    );
    expect(animateCount2).toBeGreaterThan(0);
    const pack2Items = pack2.getByRole("listitem");
    await expect(pack2Items.nth(0).getByText("Burgers")).toBeVisible();
  });
});
