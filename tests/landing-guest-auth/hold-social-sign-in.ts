import type { Page } from "@playwright/test";

const SOCIAL_SIGN_IN = "**/api/auth/sign-in/social";

export async function holdSocialSignIn(page: Page) {
  const held = Promise.withResolvers<void>();
  const requestBodies: unknown[] = [];

  await page.route(SOCIAL_SIGN_IN, async (route) => {
    requestBodies.push(route.request().postDataJSON());
    await held.promise;
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: "{}",
    });
  });

  return { requestBodies, failWithServerError: held.resolve };
}
