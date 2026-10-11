// spec: specs/08-hardening.md § 9.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton, undescribedGraphics } from "./helpers";

test.describe("Semantics and announcements", () => {
  test("Decorative graphics hidden and meaning not conveyed by colour alone", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    const tie = await seedPoll({
      state: "settled",
      options: [
        { label: "Cats", votes: ["Priya", "Ada"] },
        { label: "Dogs", votes: ["Kai", "Noor"] },
      ],
    });
    const winner = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"], suggestedBy: "Ada" },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });
    const open = await seedPoll({ options: ["Tacos", "Ramen", "Burgers"] });

    await page.goto(tie.votePath);
    await expect(
      page.getByRole("heading", { level: 1, name: /^Tied at 2 votes each\.$/ }),
    ).toBeVisible();
    await expect(page.getByText("Cats and Dogs finished level.")).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Tied options" })
        .getByText("Tied", { exact: true }),
    ).toHaveCount(2);
    await expect(page.getByText("Voting closed")).toBeVisible();
    expect.soft(await undescribedGraphics(page), "tie reveal").toEqual([]);

    await page.goto(winner.votePath);
    await expect(
      page.getByRole("region", { name: "Winning option" }).getByText("Winner"),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "It’s settled." }),
    ).toBeVisible();
    await expect(page.getByText("Voting closed")).toBeVisible();
    expect.soft(await undescribedGraphics(page), "winner reveal").toEqual([]);

    await page.goto(open.votePath);
    await expect(castButton(page)).toBeVisible();
    await expect(page.getByText(/^Voting open · closes /)).toBeVisible();
    const ramen = page.getByRole("radio", { name: "Ramen" });
    await ramen.check();
    await expect(ramen).toBeChecked();
    await expect(page.getByRole("radio", { name: "Tacos" })).not.toBeChecked();
    await expect(
      page.getByRole("group", { name: "Pick one" }).getByText("✓"),
    ).toHaveCount(1);
    expect.soft(await undescribedGraphics(page), "ballot").toEqual([]);
  });
});
