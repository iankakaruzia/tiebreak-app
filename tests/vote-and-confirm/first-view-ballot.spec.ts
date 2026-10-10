// spec: specs/04-vote-and-confirm.md § 1.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("First view", () => {
  test("First-time voter sees the ballot with no login wall", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: seedPoll default open poll (Detroit-style, Pepperoni, Margherita). Open votePath as an anonymous voter with empty storage.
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

    // expect: No sign-in, account or login prompt is shown
    await expect(page.getByRole("link", { name: /sign.?in/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /sign.?in/i })).toHaveCount(
      0,
    );
    await expect(page.getByText(/log.?in/i)).toHaveCount(0);

    // expect: Banner shows the tiebreak logo and 'Voting open · closes <Mon D> at <h:mm AM/PM>' in the browser's local time
    const banner = page.getByRole("banner");
    await expect(banner).toBeVisible();
    await expect(banner.getByText(/Voting open/)).toBeVisible();
    await expect(banner.getByText(/closes/)).toBeVisible();

    // expect: h1 is 'Pizza night: what are we ordering?'
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Pizza night: what are we ordering?",
      }),
    ).toBeVisible();

    // expect: Region 'Who's voting' has textbox 'Your name' (placeholder 'Type your name')
    const whoSection = page.getByRole("region", { name: /who.?s voting/i });
    await expect(whoSection).toBeVisible();
    await expect(
      whoSection.getByRole("textbox", { name: "Your name" }),
    ).toBeVisible();
    await expect(
      whoSection.getByRole("textbox", { name: "Your name" }),
    ).toHaveAttribute("placeholder", "Type your name");

    // expect: radiogroup 'Pick a face' with radios 'Face 1'..'Face 6'
    const faceGroup = whoSection.getByRole("radiogroup", {
      name: "Pick a face",
    });
    await expect(faceGroup).toBeVisible();
    for (let i = 1; i <= 6; i++) {
      await expect(
        faceGroup.getByRole("radio", { name: `Face ${i}` }),
      ).toBeVisible();
    }

    // expect: radiogroup 'Pick a colour' with radios 'Peach','Teal','Butter','Lilac'
    const colourGroup = whoSection.getByRole("radiogroup", {
      name: "Pick a colour",
    });
    await expect(colourGroup).toBeVisible();
    for (const colour of ["Peach", "Teal", "Butter", "Lilac"]) {
      await expect(
        colourGroup.getByRole("radio", { name: colour }),
      ).toBeVisible();
    }

    // expect: Group 'Pick one' lists exactly Detroit-style, Pepperoni, Margherita in that order
    const pickOne = page.getByRole("group", { name: "Pick one" });
    await expect(pickOne).toBeVisible();
    const optionRadios = pickOne.getByRole("radio");
    await expect(optionRadios).toHaveCount(3);
    await expect(optionRadios.nth(0)).toHaveAccessibleName("Detroit-style");
    await expect(optionRadios.nth(1)).toHaveAccessibleName("Pepperoni");
    await expect(optionRadios.nth(2)).toHaveAccessibleName("Margherita");

    // expect: No option radio is checked, no face or colour has aria-checked=true
    for (const radio of await optionRadios.all()) {
      await expect(radio).not.toBeChecked();
    }
    const faceRadios = faceGroup.getByRole("radio");
    for (const radio of await faceRadios.all()) {
      await expect(radio).not.toHaveAttribute("aria-checked", "true");
    }
    const colourRadios = colourGroup.getByRole("radio");
    for (const radio of await colourRadios.all()) {
      await expect(radio).not.toHaveAttribute("aria-checked", "true");
    }

    // expect: Text 'Votes are final — you'll confirm before it counts.' is visible
    await expect(page.getByText(/votes are final/i)).toBeVisible();

    // expect: 'Cast my vote' is disabled
    await expect(
      page.getByRole("button", { name: "Cast my vote" }),
    ).toBeDisabled();

    // expect: the ballot does not show 'Suggested by Priya' on Detroit-style
    const ballotOptions = page.getByRole("group", { name: "Pick one" });
    await expect(ballotOptions.getByText("Suggested by Priya")).toHaveCount(0);
  });
});
