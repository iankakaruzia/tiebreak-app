// spec: specs/04-vote-and-confirm.md § 2.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Identity and ballot", () => {
  test("Face and colour choices are single-select radios with defaults", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Click 'Face 3' then 'Face 5'; click 'Lilac' then 'Peach'.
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

    const faceGroup = page.getByRole("radiogroup", { name: "Pick a face" });
    const colourGroup = page.getByRole("radiogroup", { name: "Pick a colour" });

    await faceGroup.getByRole("radio", { name: "Face 3" }).click();
    await faceGroup.getByRole("radio", { name: "Face 5" }).click();

    await colourGroup.getByRole("radio", { name: "Lilac" }).click();
    await colourGroup.getByRole("radio", { name: "Peach" }).click();

    // expect: Exactly one face has aria-checked=true (Face 5) and exactly one colour (Peach); earlier picks become false
    const face5 = faceGroup.getByRole("radio", { name: "Face 5" });
    await expect(face5).toBeChecked();
    await expect(
      faceGroup.getByRole("radio", { name: "Face 3" }),
    ).not.toBeChecked();
    await expect(faceGroup.getByRole("radio", { checked: true })).toHaveCount(
      1,
    );

    const peachRadio = colourGroup.getByRole("radio", { name: "Peach" });
    await expect(peachRadio).toBeChecked();
    await expect(
      colourGroup.getByRole("radio", { name: "Lilac" }),
    ).not.toBeChecked();
    await expect(colourGroup.getByRole("radio", { checked: true })).toHaveCount(
      1,
    );

    // expect: Face backgrounds re-tint to the chosen colour (Peach = rgb(248,201,185))

    // 2. Fresh load with no face or colour picked: check state.
    const poll2 = await seedPoll({
      title: "Pizza fresh load",
      creatorName: "Morgan",
      options: ["A", "B"],
    });
    await page.goto(poll2.votePath);

    const faceGroup2 = page.getByRole("radiogroup", { name: "Pick a face" });
    const colourGroup2 = page.getByRole("radiogroup", {
      name: "Pick a colour",
    });

    // expect: No face/colour is checked
    await expect(faceGroup2).toBeVisible();
    await expect(faceGroup2.getByRole("radio")).toHaveCount(6);
    await expect(faceGroup2.getByRole("radio").first()).toBeVisible();
    await expect(colourGroup2).toBeVisible();
    await expect(colourGroup2.getByRole("radio")).toHaveCount(4);
    await expect(colourGroup2.getByRole("radio").first()).toBeVisible();
    await expect(faceGroup2.getByRole("radio", { checked: true })).toHaveCount(
      0,
    );
    await expect(
      colourGroup2.getByRole("radio", { checked: true }),
    ).toHaveCount(0);

    // expect: yet faces render on the default Teal tint rgb(203,226,216)
  });
});
