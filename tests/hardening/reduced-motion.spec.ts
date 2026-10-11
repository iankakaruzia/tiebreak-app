// spec: specs/08-hardening.md § 11.1
// seed: tests/seed.voter.spec.ts

import type { Page } from "@playwright/test";
import { expect, test } from "../fixtures";
import { castVote } from "./helpers";

function runningAnimations(page: Page) {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter(
        (animation) =>
          Number(animation.effect?.getComputedTiming().duration ?? 0) > 0,
      )
      .map((animation) => animation.constructor.name),
  );
}

test.describe("Motion and resilience", () => {
  test("Reduced motion disables reveal, reorder and width animations", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    const settled = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });
    const open = await seedPoll({
      options: [
        { label: "Tacos", votes: 5 },
        { label: "Ramen", votes: 2 },
        { label: "Burgers", votes: 2 },
      ],
    });

    await page.goto(settled.votePath);
    await expect(
      page.getByRole("region", { name: "Winning option" }),
    ).toBeVisible();
    expect(await runningAnimations(page), "reveal entrance").toEqual([]);

    await page.goto(open.votePath);
    await castVote(page, { name: "Sam", option: "Burgers" });
    const pack = page.getByRole("region", { name: "Other options" });
    const rows = pack.getByRole("listitem");
    await expect(rows.first()).toContainText("Burgers");
    expect(await runningAnimations(page), "row reorder").toEqual([]);

    const bars = pack.locator("[data-bar]");
    expect(await bars.count()).toBeGreaterThan(0);
    for (const bar of await bars.all()) {
      const transition = await bar.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          property: style.transitionProperty,
          seconds: Number.parseFloat(style.transitionDuration),
        };
      });
      expect(
        transition.property === "none" || transition.seconds === 0,
        `bar transition ${JSON.stringify(transition)}`,
      ).toBe(true);
    }
  });
});
