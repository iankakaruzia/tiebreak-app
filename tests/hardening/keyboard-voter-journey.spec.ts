// spec: specs/08-hardening.md § 7.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  castButton,
  confirmDialog,
  expectFocusTrappedIn,
  expectVisibleFocusIndicator,
  tabTo,
  voteReceipt,
} from "./helpers";

test.describe("Keyboard and focus: voter", () => {
  test("Voter completes the whole flow by keyboard only", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    const poll = await seedPoll({ options: ["Tacos", "Ramen", "Burgers"] });
    await page.goto(poll.votePath);
    await expect(castButton(page)).toBeVisible();

    const visited: number[] = [];
    const recordStop = async (control: string) => {
      await expectVisibleFocusIndicator(page, control);
      visited.push(
        await page.evaluate(
          () =>
            (document.activeElement?.getBoundingClientRect().top ?? 0) +
            window.scrollY,
        ),
      );
    };

    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toBeFocused();
    await recordStop("skip link");

    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("textbox", { name: "Your name" }),
    ).toBeFocused();
    await recordStop("name field");
    await page.keyboard.type("Sam");

    const face = page.getByRole("radio", { name: "Face 3" });
    await tabTo(page, face);
    await recordStop("face");
    await page.keyboard.press("Space");
    await expect(face).toBeChecked();

    const colour = page.getByRole("radio", { name: "Lilac" });
    await tabTo(page, colour);
    await recordStop("colour");
    await page.keyboard.press("Enter");
    await expect(colour).toBeChecked();

    await tabTo(page, page.getByRole("radio", { name: "Tacos" }));
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: "Ramen" })).toBeChecked();
    await recordStop("option");

    const cast = castButton(page);
    await tabTo(page, cast);
    await recordStop("cast button");
    expect(visited, "focus order runs top to bottom").toEqual(
      [...visited].sort((a, b) => a - b),
    );

    await page.keyboard.press("Enter");
    const dialog = confirmDialog(page);
    await expect(dialog).toBeVisible();
    await expectFocusTrappedIn(dialog, ["Tab", "Tab", "Tab", "Shift+Tab"]);
    await expectVisibleFocusIndicator(page, "dialog button");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(cast).toBeFocused();

    await page.keyboard.press("Enter");
    const yes = dialog.getByRole("button", { name: "Yes, cast it" });
    await expect(yes).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(voteReceipt(page)).toBeFocused();
    await expect(page.getByText("Vote counted, Sam")).toBeVisible();
    await expect(page.getByText("You picked Ramen")).toBeVisible();

    await page.keyboard.press("Tab");
    await expect(voteReceipt(page)).not.toBeFocused();
    await expectVisibleFocusIndicator(page, "first control after the receipt");
  });
});
