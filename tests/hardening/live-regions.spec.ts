// spec: specs/08-hardening.md § 9.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castVote, openSuggestDialog } from "./helpers";

test.describe("Semantics and announcements", () => {
  test("Race has at most one polite live region and status uses role=status", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      suggestionsEnabled: true,
      options: [
        { label: "Tacos", votes: 2 },
        { label: "Ramen", votes: 1 },
      ],
    });
    await page.goto(poll.votePath);
    await castVote(page, { name: "Sam", option: "Ramen" });

    const main = page.getByRole("main");
    const politeRegions = main.locator('[aria-live="polite"]');
    expect(await politeRegions.count()).toBeLessThanOrEqual(1);
    await expect(
      main.locator('[aria-live="polite"][role="status"]'),
    ).toHaveCount(0);

    const statuses = main.getByRole("status");
    expect(await statuses.count()).toBeGreaterThan(0);
    for (const status of await statuses.all()) {
      await expect(status).not.toHaveAttribute("aria-live", "assertive");
      await expect(status).not.toContainText(/votes? in|leads|tied/i);
    }

    const dialog = await openSuggestDialog(page);
    const idea = dialog.getByRole("textbox", { name: "Your idea" });
    await idea.fill("Tacos");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    const error = dialog.getByRole("alert");
    await expect(error).toHaveText("That one is already on the ballot.");
    const errorId = await error.getAttribute("id");
    expect(errorId).toBeTruthy();
    await expect(idea).toHaveAttribute("aria-describedby", errorId ?? "");
  });
});
