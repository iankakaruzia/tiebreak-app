import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test("Guest dashboard shows correct vote counts and singular/plural", async ({
    page,
  }) => {
    await page.goto("/dashboard?guest=1");
    const expected: Array<[string, string]> = [
      ["Pizza night: what are we ordering?", "11 votes"],
      ["Friday film club: what are we watching?", "7 votes"],
      ["Birthday brunch: where are we booking?", "0 votes"],
      ["Meal out: which date works?", "9 votes"],
      ["Lake weekend: which Airbnb?", "5 votes"],
    ];
    for (const [title, votes] of expected) {
      const card = page.getByRole("article").filter({
        has: page.getByRole("heading", { name: title }),
      });
      await expect(card.getByText(/^\d+ votes?$/)).toHaveText(votes);
    }
  });
});
