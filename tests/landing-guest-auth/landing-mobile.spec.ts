import { expect, test } from "../fixtures";

test.describe("Landing page", () => {
  test("Landing has no horizontal overflow on a narrow viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");

    const headline = page.getByRole("heading", {
      level: 1,
      name: "Stop the group chat going in circles",
    });
    await expect(headline).toBeVisible();

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(0);

    const guestLinks = page.getByRole("link", { name: "Try as guest" });
    await expect(guestLinks).toHaveCount(2);
    await expect(guestLinks.nth(0)).toBeVisible();
    await expect(guestLinks.nth(1)).toBeVisible();

    const beats = page
      .getByRole("region", { name: "How it works" })
      .getByRole("listitem");
    await expect(beats).toHaveCount(3);
    for (const beat of await beats.all()) {
      await expect(beat).toBeVisible();
    }
    await expect(
      page.getByRole("heading", { name: "Share one link" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Vote with a face" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Get a reveal" }),
    ).toBeVisible();
  });
});
