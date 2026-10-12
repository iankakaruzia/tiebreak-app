// spec: specs/08-hardening.md § 7.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton, expectTealFocusRing, tabTo } from "./helpers";

test.describe("Keyboard and focus: voter", () => {
  test("Focus ring is the 3px teal outline on voter controls", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({ suggestionsEnabled: true });
    await page.goto(poll.votePath);
    await expect(castButton(page)).toBeVisible();

    await tabTo(page, page.getByRole("textbox", { name: "Your name" }));
    await expectTealFocusRing(page, "name input");
    await page.keyboard.type("Sam");

    await tabTo(page, page.getByRole("radio", { name: "Face 1" }));
    await expectTealFocusRing(page, "face");

    await tabTo(page, page.getByRole("radio", { name: "Peach" }));
    await expectTealFocusRing(page, "colour");

    await tabTo(page, page.getByRole("radio", { name: "Tacos" }));
    await page.keyboard.press("Space");
    await expectTealFocusRing(page, "option");

    await tabTo(
      page,
      page.getByRole("button", { name: "Suggest something else" }),
    );
    await expectTealFocusRing(page, "Suggest control");

    await tabTo(page, castButton(page));
    await expectTealFocusRing(page, "cast button");
  });
});
