/// <reference lib="dom" />
// spec: specs/07-close-and-reveal.md § 13.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { SETTLED_HEADING } from "./helpers";

test.describe("Motion and responsive", () => {
  test("Entrance plays once per session and not under reduced motion", async ({
    page,
    browser,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    await page.addInitScript(() => {
      const original = Element.prototype.animate;
      const win = window as Window & {
        __animateCalls?: Array<{ keyframes: unknown; options: unknown }>;
      };
      win.__animateCalls = [];
      Element.prototype.animate = function (keyframes, options) {
        win.__animateCalls?.push({ keyframes, options });
        return original.call(this, keyframes, options);
      };
    });

    await page.goto(poll.votePath);
    await expect(
      page.getByRole("heading", { name: SETTLED_HEADING, level: 1 }),
    ).toBeVisible();

    const animateCalls = await page.evaluate(
      () =>
        (
          window as Window & {
            __animateCalls?: Array<{ keyframes: unknown; options: unknown }>;
          }
        ).__animateCalls,
    );
    expect(animateCalls?.length).toBe(1);
    expect(JSON.stringify(animateCalls?.[0]?.keyframes)).toContain(
      "translateY(8px)",
    );
    expect(JSON.stringify(animateCalls?.[0]?.options)).toContain("500");

    const sessionKeys = await page.evaluate(() =>
      Object.keys(sessionStorage).filter((key) =>
        key.startsWith("tiebreak:revealed:"),
      ),
    );
    expect(sessionKeys.length).toBe(1);

    await page.evaluate(() => {
      (
        window as Window & {
          __animateCalls?: Array<{ keyframes: unknown; options: unknown }>;
        }
      ).__animateCalls = [];
    });
    await page.reload();
    await expect(
      page.getByRole("heading", { name: SETTLED_HEADING, level: 1 }),
    ).toBeVisible();

    const animateCallsAfterReload = await page.evaluate(
      () =>
        (
          window as Window & {
            __animateCalls?: Array<{ keyframes: unknown; options: unknown }>;
          }
        ).__animateCalls,
    );
    expect(animateCallsAfterReload?.length ?? 0).toBe(0);

    const reducedContext = await browser.newContext({
      reducedMotion: "reduce",
    });
    try {
      const reducedPage = await reducedContext.newPage();
      await reducedPage.addInitScript(() => {
        const original = Element.prototype.animate;
        (window as Window & { __animateCalls?: unknown[][] }).__animateCalls =
          [];
        Element.prototype.animate = function (keyframes, options) {
          (
            window as Window & { __animateCalls?: unknown[][] }
          ).__animateCalls?.push(
            Array.isArray(keyframes) ? keyframes : [keyframes],
          );
          return original.call(this, keyframes, options);
        };
      });

      await reducedPage.goto(poll.votePath);
      await expect(
        reducedPage.getByRole("heading", { name: SETTLED_HEADING, level: 1 }),
      ).toBeVisible();

      const reducedAnimateCalls = await reducedPage.evaluate(
        () =>
          (window as Window & { __animateCalls?: unknown[][] }).__animateCalls,
      );
      expect(reducedAnimateCalls?.length ?? 0).toBe(0);
    } finally {
      await reducedContext.close();
    }
  });
});
