import { describe, expect, test } from "vitest";

import { createAuthOptions } from "./index";

describe("createAuthOptions", () => {
  test("configures Google OAuth without email and password auth", () => {
    const options = createAuthOptions({
      BETTER_AUTH_SECRET: "test-secret",
      BETTER_AUTH_URL: "https://tiebreak.example.com",
      GOOGLE_CLIENT_ID: "google-client-id",
      GOOGLE_CLIENT_SECRET: "google-client-secret",
    });

    expect(options.emailAndPassword).toBeUndefined();
    expect(options.socialProviders?.google).toEqual({
      clientId: "google-client-id",
      clientSecret: "google-client-secret",
    });
    expect(options.secret).toBe("test-secret");
    expect(options.baseURL).toBe("https://tiebreak.example.com");
    expect(options.trustedOrigins).toEqual(["https://tiebreak.example.com"]);
  });
});
