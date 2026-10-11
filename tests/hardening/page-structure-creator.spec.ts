// spec: specs/08-hardening.md § 10.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { expectSoundPageStructure } from "./helpers";

test.describe("Semantics: creator", () => {
  test("Creator pages have one main and one h1 with ordered headings", async ({
    page,
    creator,
    seedPoll,
  }) => {
    test.slow();
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { level: 1, name: `${creator.name}'s polls` }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: poll.title })).toBeVisible();
    await expectSoundPageStructure(page, "/dashboard");

    await page.goto(poll.creatorPath);
    await expect(
      page.getByRole("region", { name: "Suggestion from Sam" }),
    ).toBeVisible();
    await expectSoundPageStructure(page, "open creator poll page");

    await page.getByRole("button", { name: "End voting" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "It’s settled." }),
    ).toBeVisible();
    await expectSoundPageStructure(page, "settled creator poll page");

    await page.goto("/polls/new");
    await expect(
      page.getByRole("heading", { level: 1, name: "New poll" }),
    ).toBeVisible();
    await expectSoundPageStructure(page, "/polls/new");

    await page.getByLabel("What are you deciding?").fill("Structure check");
    await page.getByRole("textbox", { name: "Option 1" }).fill("Alpha");
    await page.getByRole("textbox", { name: "Option 2" }).fill("Beta");
    await page.getByRole("button", { name: "Create poll" }).click();
    await expect(page.getByText("Poll created")).toBeVisible();
    await expectSoundPageStructure(page, "share step");
  });
});
