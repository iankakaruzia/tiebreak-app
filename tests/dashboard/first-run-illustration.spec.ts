// spec: specs/02-dashboard.md § 1.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("First run", () => {
  test("First-run illustration is decorative and hidden on narrow screens", async ({
    page,
    creator: _creator,
  }) => {
    // Fixture: creator owns 0 polls. At 1280px wide load /dashboard.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard");

    const illustration = page.getByTestId("empty-dashboard-illustration");

    // expect: Element data-testid='empty-dashboard-illustration' is visible and has aria-hidden='true'
    await expect(illustration).toBeVisible();
    await expect(illustration).toHaveAttribute("aria-hidden", "true");

    // expect: It exposes no text, links or buttons to the accessibility tree
    // aria-hidden="true" removes it from the accessibility tree entirely; verify no
    // interactive children escape the hidden subtree by querying within the element.
    await expect(illustration.getByRole("link")).toHaveCount(0);
    await expect(illustration.getByRole("button")).toHaveCount(0);

    // Resize to 600px wide.
    await page.setViewportSize({ width: 600, height: 800 });

    // expect: The illustration is hidden
    await expect(illustration).toBeHidden();

    // expect: the heading and New poll link remain visible
    await expect(
      page.getByRole("heading", { level: 1, name: "Call it for the crew." }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("link", { name: "New poll" }),
    ).toBeVisible();
  });
});
