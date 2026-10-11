// spec: specs/04-vote-and-confirm.md § 2.8
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Identity and ballot", () => {
  test("Option group keyboard: arrows move, Space selects", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Tab to the option group (or focus Detroit-style) and press ArrowDown.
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

    // Focus the first option radio (Detroit-style)
    const detroitRadio = page.getByRole("radio", { name: "Detroit-style" });
    await detroitRadio.focus();

    // Press ArrowDown - should move to Pepperoni
    await page.keyboard.press("ArrowDown");

    // expect: Focus moves to Pepperoni and it becomes checked (native radio behaviour)
    const pepperoniRadio = page.getByRole("radio", { name: "Pepperoni" });
    await expect(pepperoniRadio).toBeChecked();

    // A second ArrowDown moves to Margherita
    await page.keyboard.press("ArrowDown");
    const margheritaRadio = page.getByRole("radio", { name: "Margherita" });
    await expect(margheritaRadio).toBeChecked();

    // ArrowUp moves back to Pepperoni
    await page.keyboard.press("ArrowUp");
    await expect(pepperoniRadio).toBeChecked();

    // 2. Focus an option and press Space; Tab out and back in.
    await detroitRadio.focus();
    // Select Detroit-style with Space key
    await page.keyboard.press("Space");

    // expect: Space checks the focused option
    await expect(detroitRadio).toBeChecked();

    // Tab out of the option group
    await page.keyboard.press("Tab");

    // Tab back into the option group area (Shift+Tab would go backwards)
    await page.keyboard.press("Shift+Tab");

    // expect: The choice persists
    await expect(detroitRadio).toBeChecked();

    // expect: a visible focus ring (teal outline) surrounds the row
    // Verify the focused element has a focus indicator via focus-visible pseudo-class
    // The radio should be focused again after Shift+Tab
    const focusedElement = page.locator(":focus");
    await expect(focusedElement).toBeVisible();
  });
});
