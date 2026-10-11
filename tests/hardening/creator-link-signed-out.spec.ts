// spec: specs/08-hardening.md § 6.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Creator links and closed states", () => {
  test("Signed-out creator link redirects to /login", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: null,
      title: "Signed-out karaoke shortlist",
      options: ["Bohemian Rhapsody", "Dancing Queen"],
    });

    await page.goto(poll.creatorPath);

    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Log in" }),
    ).toBeVisible();
    const dom = await page.content();
    for (const text of [poll.title, "Bohemian Rhapsody", "Dancing Queen"]) {
      expect(dom).not.toContain(text);
    }
  });
});
