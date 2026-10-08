import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test("Guest dashboard features the poll closing soonest", async ({
    page,
  }) => {
    await page.goto("/dashboard?guest=1");
    const featured = page
      .getByRole("region")
      .filter({ has: page.getByRole("heading", { name: "Featured poll" }) });
    const cards = featured.getByRole("article");
    await expect(cards).toHaveCount(1);
    const pizza = cards.filter({
      has: page.getByRole("heading", {
        name: "Pizza night: what are we ordering?",
      }),
    });
    await expect(pizza).toHaveCount(1);
    await expect(pizza.getByText("Open", { exact: true })).toBeVisible();
    await expect(pizza.getByText("Closing soonest")).toBeVisible();
    await expect(pizza.getByText("11 votes")).toBeVisible();
    await expect(pizza.getByText("Voting is open")).toBeVisible();
    await expect(pizza.getByText("1 suggestion waiting")).toBeVisible();

    await expect(page.getByText("Closing soonest")).toHaveCount(1);
    await expect(
      page
        .getByRole("article")
        .filter({ has: page.getByText("Closing soonest") }),
    ).toContainText("Pizza night: what are we ordering?");
  });
});
