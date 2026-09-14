import type { Database } from "@tiebreak-app/db";
import * as schema from "@tiebreak-app/db/schema/auth";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

export type AuthConfig = {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
};

export function createAuthOptions(
  env: AuthConfig,
): Omit<Parameters<typeof betterAuth>[0], "database"> {
  return {
    trustedOrigins: [env.BETTER_AUTH_URL],
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
    },
    plugins: [nextCookies()],
  };
}

export function createAuth(env: AuthConfig, database: Database) {
  return betterAuth({
    ...createAuthOptions(env),
    database: drizzleAdapter(database, {
      provider: "pg",
      schema,
    }),
  });
}
