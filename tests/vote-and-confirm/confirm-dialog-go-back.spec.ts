// spec: specs/04-vote-and-confirm.md § 3.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Confirm dialog", () => {
  test("Go back closes the dialog and keeps form values", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Pick face 3, Lilac, name 'Sam', Pepperoni. Open dialog, click 'Go back'.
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

    let castVoteRequestMade = false;
    await page.route("**/api/trpc/polls.castVote**", async (route) => {
      castVoteRequestMade = true;
      await route.continue();
    });

    await page
      .getByRole("radiogroup", { name: "Pick a face" })
      .getByRole("radio", { name: "Face 3" })
      .click();
    await page
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Lilac" })
      .click();
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Go back" }).click();

    // expect: Dialog closes, focus is on the cast button, no vote is cast
    await expect(dialog).toHaveCount(0);
    expect(castVoteRequestMade).toBe(false);

    const castButton = page.getByRole("button", {
      name: /cast my vote for Pepperoni/i,
    });
    await expect(castButton).toBeFocused();

    // expect: Name, face, colour and option are all still selected
    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveValue(
      "Sam",
    );
    await expect(page.getByRole("radio", { name: "Pepperoni" })).toBeChecked();

    const face3 = page
      .getByRole("radiogroup", { name: "Pick a face" })
      .getByRole("radio", { name: "Face 3" });
    const face3Checked =
      (await face3.getAttribute("aria-checked")) === "true" ||
      (await face3.isChecked());
    expect(face3Checked).toBe(true);

    const lilac = page
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Lilac" });
    const lilacChecked =
      (await lilac.getAttribute("aria-checked")) === "true" ||
      (await lilac.isChecked());
    expect(lilacChecked).toBe(true);

    // 2. Change the option to Margherita and reopen the dialog.
    await page.getByRole("radio", { name: "Margherita" }).check();
    await page
      .getByRole("button", { name: /cast my vote for Margherita/i })
      .click();

    const dialog2 = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog2).toBeVisible();

    // expect: Dialog shows 'Margherita' and 'Voting as Sam'
    await expect(dialog2.getByText("Margherita")).toBeVisible();
    await expect(dialog2.getByText(/voting as Sam/i)).toBeVisible();
  });
});
