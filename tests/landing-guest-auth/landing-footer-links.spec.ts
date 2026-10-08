import { expect, test } from "../fixtures";

test.describe("Landing page", () => {
  test.fixme("[KNOWN GAP] Landing footer links Privacy, Terms and Contact lead to real destinations", async ({
    page,
  }) => {
    await page.goto("/");
    const footerNav = page.getByRole("navigation", { name: "Footer" });
    const privacy = footerNav.getByRole("link", { name: "Privacy" });
    const terms = footerNav.getByRole("link", { name: "Terms" });
    const contact = footerNav.getByRole("link", { name: "Contact" });

    for (const link of [privacy, terms, contact]) {
      await expect(link).toBeVisible();
      await expect(link).not.toHaveAttribute("href", "#main-content");
      await expect(link).not.toHaveAttribute("href", /^#/);
    }

    const hrefs = await Promise.all(
      [privacy, terms, contact].map((link) => link.getAttribute("href")),
    );
    expect(new Set(hrefs).size).toBe(3);
  });
});
