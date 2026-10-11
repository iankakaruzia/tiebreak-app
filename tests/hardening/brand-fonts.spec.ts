// spec: specs/08-hardening.md § 11.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton } from "./helpers";

test.describe("Motion and resilience", () => {
  test("Brand fonts load", async ({ page, seedPoll }) => {
    const poll = await seedPoll();
    await page.goto(poll.votePath);
    await expect(castButton(page)).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const heading = page.getByRole("heading", { level: 1 });
    const paragraph = page.getByText(
      "Votes are final — you’ll confirm before it counts.",
    );
    await expect(heading).toHaveCSS("font-family", /^"?Gabarito/);
    await expect(paragraph).toHaveCSS("font-family", /^"?Karla/);
    await expect(page.locator("body")).toHaveCSS("font-family", /^"?Karla/);

    for (const text of [heading, paragraph]) {
      const loaded = await text.evaluate((element) => {
        const style = getComputedStyle(element);
        const [family] = style.fontFamily.split(",");
        return document.fonts.check(
          `${style.fontWeight} ${style.fontSize} ${family}`,
        );
      });
      expect(loaded).toBe(true);
    }
    const brandFaces = await page.evaluate(() =>
      [...document.fonts]
        .filter((face) => face.status === "loaded")
        .map((face) => face.family.replaceAll('"', "")),
    );
    expect(brandFaces).toEqual(expect.arrayContaining(["Gabarito", "Karla"]));
  });
});
