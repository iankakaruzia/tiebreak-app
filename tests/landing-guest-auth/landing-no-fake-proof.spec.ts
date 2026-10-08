import { expect, test } from "../fixtures";

test.describe("Landing page", () => {
  test("Landing has no fabricated testimonials, logos or press", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Stop the group chat going in circles",
      }),
    ).toBeVisible();

    await expect(page.locator("body")).not.toHaveText(
      /testimonial|as seen in|trusted by|featured in|\d+,?\d*\+? (users|teams|groups)/i,
    );

    await expect(page.locator("blockquote")).toHaveCount(0);
    await expect(page.locator("img:not([aria-hidden=true] img)")).toHaveCount(
      0,
    );

    const heroCard = page.locator("[aria-hidden=true]").filter({
      hasText: "Pizza night: what are we ordering?",
    });
    await expect(heroCard).toHaveCount(1);
    await expect(heroCard).toHaveAttribute("aria-hidden", "true");
    await expect(
      page
        .getByRole("paragraph")
        .filter({ hasText: "Pizza night: what are we ordering?" }),
    ).toHaveCount(0);
  });
});
