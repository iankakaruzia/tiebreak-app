import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test.fixme("[KNOWN GAP] Guest poll cards show when each open poll closes", async ({
    page,
  }) => {
    await page.goto("/dashboard?guest=1");
    const pizza = page.getByRole("article").filter({
      has: page.getByRole("heading", {
        name: "Pizza night: what are we ordering?",
      }),
    });
    await expect(pizza.getByText("Closing soonest")).toBeVisible();
    await expect(pizza.getByText(/Closes /)).toBeVisible();

    for (const title of [
      "Friday film club: what are we watching?",
      "Birthday brunch: where are we booking?",
    ]) {
      const card = page.getByRole("article").filter({
        has: page.getByRole("heading", { name: title }),
      });
      await expect(card.getByText(/Closes /)).toBeVisible();
    }
  });
});
