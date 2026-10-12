// spec: specs/08-hardening.md § 11.2
// seed: tests/seed.voter.spec.ts

import type { Locator } from "@playwright/test";
import { expect, test } from "../fixtures";
import { brokenImages, castButton, castVote, tokenColour } from "./helpers";

async function expectTintedCircle(circle: Locator, name: string) {
  const style = await circle.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      background: computed.backgroundColor,
      radius: Number.parseFloat(computed.borderTopLeftRadius),
      width: element.getBoundingClientRect().width,
    };
  });
  expect.soft(style.background, `${name} tint`).toMatch(/^rgb\(/);
  expect.soft(style.background, `${name} tint`).not.toBe(tokenColour("cream"));
  expect.soft(style.width, `${name} is drawn`).toBeGreaterThan(0);
  expect.soft(style.radius, `${name} is round`).toBeGreaterThan(0);
}

test.describe("Motion and resilience", () => {
  test("Avatars fall back to tinted circles when DiceBear is unreachable", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    const options = [
      { label: "Tacos", votes: ["Priya", "Ada"], suggestedBy: "Ada" },
      { label: "Ramen", votes: ["Kai"] },
      {
        label: "Just order salads",
        suggestedBy: "Noor",
        suggestionStatus: "pending" as const,
      },
    ];
    const open = await seedPoll({ options });
    const settled = await seedPoll({ state: "settled", options });
    await page.route("https://api.dicebear.com/**", (route) =>
      route.abort("failed"),
    );

    await page.goto(open.votePath);
    await expect(castButton(page)).toBeVisible();
    const faces = page
      .getByRole("radiogroup", { name: "Pick a face" })
      .getByRole("radio");
    await expect(faces).toHaveCount(6);
    await expect(faces.locator("img")).toHaveCount(0);
    for (const face of await faces.all()) {
      await expectTintedCircle(face, "face");
    }
    expect(await brokenImages(page), "ballot").toEqual([]);

    await castVote(page, { name: "Sam", option: "Ramen" });
    const suggester = page
      .getByRole("region", { name: "Leading option" })
      .getByText("Suggested by Ada");
    await expect(suggester).toBeVisible();
    await expectTintedCircle(
      suggester.locator(":scope > *").first(),
      "suggester",
    );
    expect(await brokenImages(page), "race").toEqual([]);

    await page.goto(settled.votePath);
    const winner = page.getByRole("region", { name: "Winning option" });
    await expect(winner).toBeVisible();
    for (const backer of ["Priya", "Ada"]) {
      await expectTintedCircle(
        winner
          .getByRole("listitem")
          .filter({ hasText: backer })
          .locator(":scope > *")
          .first(),
        `backer ${backer}`,
      );
    }
    expect(await brokenImages(page), "reveal").toEqual([]);
  });
});
