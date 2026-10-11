// spec: specs/07-close-and-reveal.md § 2.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Auto-close on public surface", () => {
  test("Ballot left open past the deadline refuses the vote and records nothing", async ({
    page,
    seedPoll,
  }) => {
    const now = Date.now();
    const deadline = now + 8_000 + 250;
    const poll = await seedPoll({
      now,
      closesInMs: 8_000,
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
        "Burgers",
      ],
    });

    await page.goto(poll.votePath);

    await page.getByRole("textbox", { name: "Your name" }).fill("Mo");
    await page
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "Tacos" })
      .check();

    await page.waitForFunction(
      (deadlineTimestamp) => Date.now() >= deadlineTimestamp,
      deadline,
    );

    await page.getByRole("button", { name: /cast my vote/i }).click();
    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    const voteCountedVisible = page.getByText(/vote counted/i);
    await expect(voteCountedVisible).toHaveCount(0);

    const showsError = page.getByText(
      /could not cast your vote|poll is closed/i,
    );
    const showsReveal = page.getByRole("heading", {
      name: "It’s settled.",
      level: 1,
    });
    await expect(showsError.or(showsReveal)).toBeVisible({ timeout: 10_000 });

    await page.reload();
    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();

    const winnerRegion = page.getByRole("region", { name: "Winning option" });
    await expect(winnerRegion.getByText("2 votes")).toBeVisible();
    await expect(page.getByText("Mo", { exact: true })).toHaveCount(0);
  });
});
