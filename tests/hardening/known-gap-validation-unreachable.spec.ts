// spec: specs/08-hardening.md § 14.10
// seed: tests/seed.spec.ts
// bug: B5

import { expect, test } from "../fixtures";
import { castButton, confirmDialog, knownBug, knownBugTest } from "./helpers";

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Vote-page validation messages cannot be reached",
    knownBug(
      "B5: the cast button is disabled until the form is valid, so no validation error is ever shown",
    ),
    async ({ page, seedPoll }) => {
      const poll = await seedPoll();
      await page.goto(poll.votePath);
      const name = page.getByRole("textbox", { name: "Your name" });
      const cast = castButton(page);
      await expect(cast).toBeVisible();

      await expect(cast).toBeEnabled();
      await cast.click();

      const nameError = page
        .getByRole("alert")
        .filter({ hasText: /add a name/i });
      const optionError = page
        .getByRole("alert")
        .filter({ hasText: "Pick an option before you cast" });
      await expect(nameError).toBeVisible();
      await expect(optionError).toBeVisible();
      await expect(confirmDialog(page)).toHaveCount(0);

      const nameErrorId = await nameError.getAttribute("id");
      expect(nameErrorId).toBeTruthy();
      await expect(name).toHaveAttribute("aria-invalid", "true");
      await expect(name).toHaveAttribute(
        "aria-describedby",
        new RegExp(nameErrorId ?? "missing"),
      );
      await expect(name).toBeFocused();

      await name.fill("Sam");
      await cast.click();
      await expect(nameError).toHaveCount(0);
      await expect(optionError).toBeVisible();
      await expect(
        page
          .getByRole("group", { name: "Pick one" })
          .getByRole("radio")
          .first(),
      ).toBeFocused();
    },
  );
});
