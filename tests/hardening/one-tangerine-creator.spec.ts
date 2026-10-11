// spec: specs/08-hardening.md § 12.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { nonDecorativeTangerineFills } from "./helpers";

test.describe("Design-system invariants: creator", () => {
  test("One tangerine moment on dashboard and create screens", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [{ label: "Tacos", votes: 2 }, "Ramen"],
    });

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: poll.title })).toBeVisible();
    const onDashboard = await nonDecorativeTangerineFills(page);
    expect
      .soft(onDashboard.length, `/dashboard: ${onDashboard}`)
      .toBeLessThanOrEqual(1);

    await page.goto("/polls/new");
    await expect(
      page.getByRole("heading", { level: 1, name: "New poll" }),
    ).toBeVisible();
    const onCreate = await nonDecorativeTangerineFills(page);
    expect
      .soft(onCreate.length, `/polls/new: ${onCreate}`)
      .toBeLessThanOrEqual(1);
  });
});
