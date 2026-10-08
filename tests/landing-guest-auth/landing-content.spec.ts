import { expect, test } from "../fixtures";

test.describe("Landing page", () => {
  test("Landing shows headline, product explanation and page title", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Tiebreak — settle it with the crew");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Stop the group chat going in circles",
      }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Tiebreak turns “whatever works” into a decision: one link, one vote each, and a live race everybody can see.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Guest mode opens a real sample poll. No account, nothing to install.",
      ),
    ).toBeVisible();

    const footer = page.getByRole("contentinfo");
    await expect(
      footer.getByText("Tiebreak — settle it with the crew"),
    ).toBeVisible();
    const footerNav = footer.getByRole("navigation", { name: "Footer" });
    await expect(
      footerNav.getByRole("link", { name: "Privacy" }),
    ).toBeVisible();
    await expect(footerNav.getByRole("link", { name: "Terms" })).toBeVisible();
    await expect(
      footerNav.getByRole("link", { name: "Contact" }),
    ).toBeVisible();
  });
});
