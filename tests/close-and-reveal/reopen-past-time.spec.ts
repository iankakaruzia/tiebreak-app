// spec: specs/07-close-and-reveal.md § 11.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

function yesterdayDatetimeLocal(): string {
  const d = new Date(Date.now() - 24 * 60 * 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function currentMinuteDatetimeLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

test.describe("Reopen", () => {
  test("Reopen with a past or current time is refused", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      title: "Pizza night: what are we ordering?",
      options: [
        {
          label: "Detroit-style",
          votes: ["Priya", "Ada", "Kai"],
          suggestedBy: "Priya",
        },
        { label: "Pepperoni", votes: ["Noor", "Theo"] },
        { label: "Margherita", votes: ["Lena"] },
      ],
    });

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "Reopen voting" }).click();

    const dialog = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog).toBeVisible();

    const field = dialog.locator("#reopen-closes-at");

    await field.fill(yesterdayDatetimeLocal());
    await dialog.getByRole("button", { name: "Reopen voting" }).click();

    await expect(
      dialog.getByText("Choose a future closing time."),
    ).toBeVisible();
    await expect(dialog).toBeVisible();
    await expect(page.getByText("It’s settled.")).toBeVisible();

    await field.fill(currentMinuteDatetimeLocal());
    await dialog.getByRole("button", { name: "Reopen voting" }).click();

    await expect(
      dialog.getByText("Choose a future closing time."),
    ).toBeVisible();
    await expect(dialog).toBeVisible();

    await field.fill("");
    await dialog.getByRole("button", { name: "Reopen voting" }).click();

    await expect(dialog).toBeVisible();
    await expect(page.getByText("It’s settled.")).toBeVisible();
  });
});
