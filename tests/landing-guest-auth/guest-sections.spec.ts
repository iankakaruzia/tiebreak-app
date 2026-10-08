import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test("Guest dashboard separates open and settled polls", async ({ page }) => {
    await page.goto("/dashboard?guest=1");
    const sectionHeadings = page
      .getByRole("main")
      .getByRole("heading", { level: 2 })
      .filter({ hasText: /^(Featured poll|Still open|Settled)$/ });
    await expect(sectionHeadings).toHaveText([
      "Featured poll",
      "Still open",
      "Settled",
    ]);

    const section = (name: string) =>
      page
        .getByRole("region")
        .filter({ has: page.getByRole("heading", { name, exact: true }) });
    const card = (title: string) =>
      page.getByRole("article").filter({
        has: page.getByRole("heading", { name: title }),
      });

    const stillOpen = section("Still open");
    await expect(stillOpen.getByRole("article")).toHaveCount(2);
    for (const title of [
      "Friday film club: what are we watching?",
      "Birthday brunch: where are we booking?",
    ]) {
      const c = stillOpen.getByRole("article").filter({
        has: page.getByRole("heading", { name: title }),
      });
      await expect(c).toHaveCount(1);
      await expect(c.getByText("Voting is open")).toBeVisible();
    }

    const settled = section("Settled");
    await expect(settled.getByRole("article")).toHaveCount(2);
    for (const title of [
      "Meal out: which date works?",
      "Lake weekend: which Airbnb?",
    ]) {
      const c = settled.getByRole("article").filter({
        has: page.getByRole("heading", { name: title }),
      });
      await expect(c).toHaveCount(1);
      await expect(c.getByText("Settled", { exact: true })).toBeVisible();
      await expect(c.getByText("Result settled")).toBeVisible();
    }

    await expect(page.getByRole("article")).toHaveCount(5);
    await expect(
      stillOpen.getByRole("heading", { name: /Meal out|Lake weekend/ }),
    ).toHaveCount(0);
    await expect(
      settled.getByRole("heading", {
        name: /Friday film|Birthday brunch|Pizza/,
      }),
    ).toHaveCount(0);

    const openCard = card("Friday film club: what are we watching?");
    const settledCard = card("Meal out: which date works?");
    const styles = (locator: typeof openCard) =>
      locator.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { background: cs.backgroundColor, border: cs.borderColor };
      });
    const openStyles = await styles(openCard);
    const settledStyles = await styles(settledCard);
    expect(settledStyles.background).not.toBe(openStyles.background);
    expect(settledStyles.border).not.toBe(openStyles.border);
  });
});
