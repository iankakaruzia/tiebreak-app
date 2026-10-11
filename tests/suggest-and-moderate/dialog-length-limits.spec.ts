// spec: specs/05-suggest-and-moderate.md § 2.7
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest dialog", () => {
  test("Input length limits: idea 80, name 60", async ({
    page,
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });

    await page.goto(poll.votePath);

    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    const ideaInput = dialog.getByRole("textbox", { name: "Your idea" });
    const nameInput = dialog.getByRole("textbox", { name: "Your name" });

    const ninetyAs = "a".repeat(90);
    const seventyBs = "b".repeat(70);
    await ideaInput.fill(ninetyAs);
    await nameInput.fill(seventyBs);

    await expect(ideaInput).toHaveValue("a".repeat(80));

    await expect(nameInput).toHaveValue("b".repeat(60));

    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    const eightyAs = "a".repeat(80);
    await expect(
      page.getByText(
        new RegExp(`Your suggestion “${eightyAs}” is waiting on Morgan\\.`),
      ),
    ).toBeVisible();

    const eightyOneAs = "a".repeat(81);
    const resValid = await request.post(`${baseURL}/api/trpc/polls.suggest`, {
      headers: { "Content-Type": "application/json" },
      data: {
        json: {
          pollId: poll.id,
          label: "c".repeat(80),
          voterName: "d".repeat(60),
          voterAvatar: { seed: "Priya", tint: "f8c9b9" },
          voterToken: `tok-boundary-valid-${poll.id}`,
        },
      },
    });
    expect(resValid.status()).toBe(200);

    const res81 = await request.post(`${baseURL}/api/trpc/polls.suggest`, {
      headers: { "Content-Type": "application/json" },
      data: {
        json: {
          pollId: poll.id,
          label: eightyOneAs,
          voterName: "Riley",
          voterAvatar: { seed: "Priya", tint: "f8c9b9" },
          voterToken: `tok-boundary-label-${poll.id}`,
        },
      },
    });

    expect(res81.status()).toBe(400);
    const body81 = await res81.json();
    const code81 =
      body81?.error?.data?.code ??
      (Array.isArray(body81) ? body81[0]?.error?.data?.code : undefined);
    expect(code81).toBe("BAD_REQUEST");

    const sixtyOneBs = "b".repeat(61);
    const resName = await request.post(`${baseURL}/api/trpc/polls.suggest`, {
      headers: { "Content-Type": "application/json" },
      data: {
        json: {
          pollId: poll.id,
          label: "Valid label",
          voterName: sixtyOneBs,
          voterAvatar: { seed: "Priya", tint: "f8c9b9" },
          voterToken: `tok-boundary-name-${poll.id}`,
        },
      },
    });

    expect(resName.status()).toBe(400);
    const bodyName = await resName.json();
    const codeName =
      bodyName?.error?.data?.code ??
      (Array.isArray(bodyName) ? bodyName[0]?.error?.data?.code : undefined);
    expect(codeName).toBe("BAD_REQUEST");
  });
});
