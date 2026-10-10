// spec: specs/04-vote-and-confirm.md § 7.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Failure and resilience", () => {
  test("Avatar images fail: faces fall back to tinted circles", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Abort https://api.dicebear.com/** before loading.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    // Note: stubAvatars fixture is auto-applied and stubs DiceBear with a tiny SVG.
    // For this test we want to simulate img load failure.
    // We override to abort (no response), simulating network failure.
    await page.route("https://api.dicebear.com/**", (route) =>
      route.abort("failed"),
    );

    await page.goto(poll.votePath);

    const faceGroup = page.getByRole("radiogroup", { name: "Pick a face" });
    await expect(faceGroup).toBeVisible();

    // expect: All six face buttons render (even though images failed)
    for (let i = 1; i <= 6; i++) {
      await expect(
        faceGroup.getByRole("radio", { name: `Face ${i}` }),
      ).toBeVisible();
    }

    // expect: Clicking 'Face 2' sets aria-checked=true (verified live)
    await faceGroup.getByRole("radio", { name: "Face 2" }).click();

    const face2 = faceGroup.getByRole("radio", { name: "Face 2" });
    const face2Checked =
      (await face2.getAttribute("aria-checked")) === "true" ||
      (await face2.isChecked());
    expect(face2Checked).toBe(true);

    // expect: Choosing 'Lilac' re-tints the circles
    await page
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Lilac" })
      .click();

    const lilac = page
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Lilac" });
    const lilacChecked =
      (await lilac.getAttribute("aria-checked")) === "true" ||
      (await lilac.isChecked());
    expect(lilacChecked).toBe(true);

    // expect: casting still works (with fallback identity)
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(page.getByText(/vote counted/i)).toBeVisible();
  });
});
