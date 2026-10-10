// spec: specs/04-vote-and-confirm.md § 4.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Casting and receipt", () => {
  test("No takebacks after casting", async ({ page, seedPoll }) => {
    // 1. Fixture: default open poll. Cast a vote, then inspect the page.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.votePath);

    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(page.getByText(/vote counted/i)).toBeVisible();

    // expect: No radios, no 'Cast my vote' button, no form and no change/undo/remove-vote control anywhere
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveCount(
      0,
    );
    await expect(page.getByRole("button", { name: /change/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /undo/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /remove/i })).toHaveCount(0);

    // expect: Remaining buttons are only 'Copy link · nudge the stragglers' and 'Suggest something else'
    await expect(
      page.getByRole("button", { name: /copy link/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /suggest something else/i }),
    ).toBeVisible();

    // 2. Press Tab through the page — no hidden ballot control should receive focus.
    await page.locator("body").focus();
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      const onBallot = await page.evaluate(() => {
        const element = document.activeElement as HTMLInputElement | null;
        return (
          element?.getAttribute("role") === "radio" ||
          element?.type === "radio" ||
          element?.getAttribute("aria-label") === "Your name" ||
          (element?.labels?.[0]?.textContent ?? "").includes("Your name")
        );
      });
      expect(onBallot).toBe(false);
    }
  });
});
