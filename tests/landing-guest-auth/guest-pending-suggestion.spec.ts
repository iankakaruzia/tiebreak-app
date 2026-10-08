import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test("Guest dashboard flags the pending suggestion only on pizza night", async ({
    page,
  }) => {
    await page.goto("/dashboard?guest=1");
    await expect(page.getByText(/suggestions? waiting/)).toHaveCount(1);
    const pizza = page.getByRole("article").filter({
      has: page.getByRole("heading", {
        name: "Pizza night: what are we ordering?",
      }),
    });
    await expect(pizza.getByText("1 suggestion waiting")).toBeVisible();

    const others = page.getByRole("article").filter({
      hasNot: page.getByRole("heading", {
        name: "Pizza night: what are we ordering?",
      }),
    });
    await expect(others).toHaveCount(4);
    await expect(others.getByText(/suggestions? waiting/)).toHaveCount(0);
  });
});
