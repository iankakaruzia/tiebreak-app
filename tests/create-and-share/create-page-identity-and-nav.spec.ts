// spec: specs/03-create-and-share.md § 7.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Navigation, responsive and keyboard", () => {
  test.fixme("[KNOWN GAP] Create page shows a generic avatar and only Cancel leads back to the dashboard", async ({
    page,
    creator,
  }) => {
    // B27: Create page shows a placeholder account avatar.
    // A fixed "Your account" DiceBear image rather than the signed-in creator.
    // Cancel is the only way back to the dashboard.

    // 1. Starting state: signed-in creator on /polls/new.
    await page.goto("/polls/new");

    const nav = page.getByRole("navigation", { name: "Poll creation" });
    await expect(nav).toBeVisible();

    // Spec expectation (fails today):
    // expect: The nav shows the signed-in creator's identity and links back to the dashboard
    await expect(nav.getByText(creator.name)).toBeVisible();

    // Known gap (what the app actually does):
    // The nav contains only the Tiebreak wordmark link and an avatar with role="img"
    // and accessible name "Your account" (a generic placeholder).
    // The only link to /dashboard is "Cancel".
    const avatar = nav.getByRole("img", { name: "Your account" });
    await expect(avatar).toBeVisible();
    await expect(nav.getByRole("link", { name: /dashboard/i })).toHaveCount(0);
  });
});
