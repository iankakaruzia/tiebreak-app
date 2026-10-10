// spec: specs/04-vote-and-confirm.md § 2.6
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Identity and ballot", () => {
  test("Defaults are submitted when face and colour are not chosen; name is trimmed", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Capture the castVote request. Fill name '  Sam  ', select Pepperoni, do not pick a face or colour, cast and confirm.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.votePath);

    let capturedBody: Record<string, unknown> | null = null;
    await page.route("**/api/trpc/polls.castVote**", async (route) => {
      const postBody = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      // Extract from tRPC batch body
      capturedBody =
        (postBody?.["0"] as Record<string, unknown>) ?? postBody ?? null;
      await route.continue();
    });

    await page.getByRole("textbox", { name: "Your name" }).fill("  Sam  ");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    // expect: Receipt heading reads 'Vote counted, Sam'
    await expect(page.getByText(/vote counted, Sam/i)).toBeVisible();

    // expect: Request voterName is exactly 'Sam'
    expect(capturedBody).not.toBeNull();
    const input = (capturedBody as Record<string, unknown>)?.json as Record<
      string,
      unknown
    >;
    const voterName = input?.voterName ?? capturedBody?.voterName;
    expect(voterName).toBe("Sam");

    // expect: voterAvatar is {seed:'Priya', tint:'cbe2d8'} (first face, Teal)
    const voterAvatar = (input?.voterAvatar ??
      capturedBody?.voterAvatar) as Record<string, unknown>;
    expect(voterAvatar?.seed).toBe("Priya");
    expect(voterAvatar?.tint).toBe("cbe2d8");

    // 2. Repeat in a fresh voter choosing 'Face 3' and 'Lilac'.
    const poll2 = await seedPoll({
      title: "Pizza night 2",
      creatorName: "Morgan",
      options: ["A", "B", "C"],
    });

    await page.goto(poll2.votePath);

    let capturedBody2: Record<string, unknown> | null = null;
    await page.route("**/api/trpc/polls.castVote**", async (route) => {
      const postBody = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      capturedBody2 =
        (postBody?.["0"] as Record<string, unknown>) ?? postBody ?? null;
      await route.continue();
    });

    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page
      .getByRole("radiogroup", { name: "Pick a face" })
      .getByRole("radio", { name: "Face 3" })
      .click();
    await page
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Lilac" })
      .click();
    await page
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "A", exact: true })
      .check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog2 = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog2).toBeVisible();
    await dialog2.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(page.getByText(/vote counted/i)).toBeVisible();

    // expect: voterAvatar is {seed:'Kai', tint:'e3d2f2'}
    expect(capturedBody2).not.toBeNull();
    const input2 = (capturedBody2 as Record<string, unknown>)?.json as Record<
      string,
      unknown
    >;
    const voterAvatar2 = (input2?.voterAvatar ??
      capturedBody2?.voterAvatar) as Record<string, unknown>;
    expect(voterAvatar2?.seed).toBe("Kai");
    expect(voterAvatar2?.tint).toBe("e3d2f2");
  });
});
