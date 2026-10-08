import { expect, test } from "../fixtures";

test.describe("Creator session", () => {
  test.fixme("[KNOWN GAP] New poll page has the creator header and user menu", async ({
    page,
    creator,
  }) => {
    await page.goto("/polls/new");
    await expect(
      page.getByRole("heading", { level: 1, name: "New poll" }),
    ).toBeVisible();

    const userMenu = page
      .getByRole("banner")
      .getByRole("button", { name: creator.name });
    await userMenu.click();
    await expect(
      page.getByRole("menuitem", { name: "Sign Out" }),
    ).toBeVisible();
  });
});
