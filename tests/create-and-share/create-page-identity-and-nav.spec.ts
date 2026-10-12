// spec: specs/03-create-and-share.md § 7.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Navigation, responsive and keyboard", () => {
  test("Create page shows the signed-in creator and a link back to the dashboard", async ({
    page,
    creator,
  }) => {
    await page.goto("/polls/new");

    const banner = page.getByRole("banner");
    await expect(
      banner.getByRole("button", { name: creator.name }),
    ).toBeVisible();
    await expect(page.getByRole("img", { name: "Your account" })).toHaveCount(
      0,
    );
    await expect(
      banner.getByRole("link", { name: "My polls" }),
    ).toHaveAttribute("href", "/dashboard");
  });
});
