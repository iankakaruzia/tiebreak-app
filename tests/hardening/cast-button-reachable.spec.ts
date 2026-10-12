// spec: specs/08-hardening.md § 3.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton, PHONE_320_SHORT } from "./helpers";

test.describe("Reflow and touch targets", () => {
  test("Primary cast button stays reachable while scrolling a 10-option ballot at 320x568", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      options: Array.from({ length: 10 }, (_, index) => `Option ${index + 1}`),
    });

    await page.setViewportSize(PHONE_320_SHORT);
    await page.goto(poll.votePath);
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "Option 1", exact: true })
      .check();

    const cast = castButton(page);
    await expect(cast).toBeEnabled();

    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect(cast).toBeInViewport({ ratio: 1 });
    const box = await cast.boundingBox();
    if (!box) throw new Error("Cast button has no bounding box");
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(PHONE_320_SHORT.width);
    expect(box.y + box.height).toBeLessThanOrEqual(PHONE_320_SHORT.height);
    await cast.click({ trial: true });

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(cast).toBeEnabled();
    await expect(
      page.getByRole("heading", { level: 1, name: poll.title }),
    ).toBeInViewport();
  });
});
