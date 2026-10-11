import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { test as base } from "@playwright/test";
import { createAuthOptions } from "@tiebreak-app/auth";
import { createDb } from "@tiebreak-app/db";
import * as authSchema from "@tiebreak-app/db/schema/auth";
import {
  type NewOption,
  type NewVote,
  options,
  polls,
  votes,
} from "@tiebreak-app/db/schema/polls";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { testUtils } from "better-auth/plugins";
import { eq, inArray } from "drizzle-orm";

export { expect } from "@playwright/test";

export const AGENT_HOLDS_SEED_PAUSED_TIMEOUT_MS = 30 * 60_000;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is missing. Copy .env.e2e.example to .env.e2e.`);
  }
  return value;
}

function databaseTarget(connectionString: string): string {
  const { hostname, pathname } = new URL(connectionString);
  return `${hostname.replace("-pooler.", ".")}${pathname}`;
}

function requireDatabaseOtherThanTheApps(): string {
  const url = requireEnv("DATABASE_URL");
  const appEnvFile = path.resolve(import.meta.dirname, "../apps/web/.env");
  const appUrl = existsSync(appEnvFile)
    ? parseEnv(readFileSync(appEnvFile, "utf8")).DATABASE_URL
    : undefined;
  if (appUrl && databaseTarget(appUrl) === databaseTarget(url)) {
    throw new Error(
      "DATABASE_URL in .env.e2e is the app's own database. Point it at the Neon e2e branch.",
    );
  }
  return url;
}

const db = createDb({ DATABASE_URL: requireDatabaseOtherThanTheApps() });

const googleBypassingTestAuth = betterAuth({
  ...createAuthOptions({
    BETTER_AUTH_URL: requireEnv("BETTER_AUTH_URL"),
    BETTER_AUTH_SECRET: requireEnv("BETTER_AUTH_SECRET"),
    GOOGLE_CLIENT_ID: requireEnv("GOOGLE_CLIENT_ID"),
    GOOGLE_CLIENT_SECRET: requireEnv("GOOGLE_CLIENT_SECRET"),
  }),
  database: drizzleAdapter(db, { provider: "pg", schema: authSchema }),
  plugins: [testUtils()],
});

const TINTS = ["f8c9b9", "cbe2d8", "f6e0a4", "e3d2f2"];
const NAMES = ["Priya", "Ada", "Kai", "Noor", "Theo", "Lena", "Jonah", "Sam"];
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const VOTE_PAGE_FACE_SEEDS = NAMES.slice(0, 6);

const hash = (text: string) =>
  [...text].reduce((sum, char) => sum + char.charCodeAt(0), 0);

const castWithinLastHourOldestFirst = (now: number, index: number) =>
  new Date(now - 60 * MINUTE + index * MINUTE);

const deletePollsCreatedThroughTheUi = (creatorId: string) =>
  db.delete(polls).where(eq(polls.creatorId, creatorId));

const avatarFor = (name: string, index = hash(name)) => ({
  seed: VOTE_PAGE_FACE_SEEDS[index % VOTE_PAGE_FACE_SEEDS.length] ?? "Priya",
  tint: TINTS[index % TINTS.length] ?? "cbe2d8",
});

export type OptionSpec =
  | string
  | {
      label: string;
      /** A vote count, or the names of the voters who backed it. */
      votes?: number | string[];
      /** Makes this a voter suggestion from that person. */
      suggestedBy?: string;
      /** Defaults to "approved" when `suggestedBy` is set. */
      suggestionStatus?: "pending" | "approved" | "declined";
    };

export type PollSpec = {
  title?: string;
  /** Pass `creator.id` to make the signed-in creator the owner. */
  creatorId?: string | null;
  creatorName?: string;
  type?: "single" | "multi";
  maxChoices?: number;
  suggestionsEnabled?: boolean;
  /**
   * open: accepting votes. expired: still marked open with the deadline
   * passed, so the next read auto-settles it. settled: already closed.
   */
  state?: "open" | "expired" | "settled";
  /** Time until an open poll closes. Defaults to 24 hours. */
  closesInMs?: number;
  /** Optional seed timestamp for deterministic time-dependent tests. */
  now?: number;
  options?: OptionSpec[];
};

export type SeededPoll = {
  id: string;
  title: string;
  /** Public vote page. */
  votePath: string;
  /** Owner-only results and moderation page. */
  creatorPath: string;
  /** Option ids keyed by label. */
  optionIds: Record<string, string>;
  /** Seeded voters, in cast order. `token` is their browser token. */
  voters: Array<{ name: string; token: string; optionLabel: string }>;
};

export async function updatePollShareUrl(pollId: string, shareUrl: string) {
  await db.update(polls).set({ shareUrl }).where(eq(polls.id, pollId));
}

export type Creator = { id: string; name: string; email: string };

type Fixtures = {
  /** Signs the test's browser context in as a brand-new creator. */
  creator: Creator;
  /** Creates a second creator for ownership-isolation scenarios. */
  otherCreator: Creator;
  /** Inserts a poll in a given state and removes it after the test. */
  seedPoll: (spec?: PollSpec) => Promise<SeededPoll>;
  /** Makes this browser a known voter on a poll before the page loads. */
  asVoter: (pollId: string, token: string) => Promise<void>;
  stubAvatars: undefined;
};

export const test = base.extend<Fixtures>({
  creator: async ({ context, baseURL }, use) => {
    const { test: helpers } = await googleBypassingTestAuth.$context;
    const user = await helpers.saveUser(
      helpers.createUser({
        name: "Casey Tester",
        email: `e2e-${crypto.randomUUID()}@tiebreak.test`,
      }),
    );
    try {
      await context.addCookies(
        await helpers.getCookies({
          userId: user.id,
          domain: new URL(baseURL ?? "http://localhost").hostname,
        }),
      );

      await use({ id: user.id, name: user.name, email: user.email });
    } finally {
      await deletePollsCreatedThroughTheUi(user.id);
      await helpers.deleteUser(user.id);
    }
  },

  otherCreator: async ({ playwright: _playwright }, use) => {
    const { test: helpers } = await googleBypassingTestAuth.$context;
    const user = await helpers.saveUser(
      helpers.createUser({
        name: "Other Creator",
        email: `e2e-other-${crypto.randomUUID()}@tiebreak.test`,
      }),
    );
    try {
      await use({ id: user.id, name: user.name, email: user.email });
    } finally {
      await helpers.deleteUser(user.id);
    }
  },

  seedPoll: async ({ baseURL }, use) => {
    const created: string[] = [];

    await use(async (spec = {}) => {
      const id = crypto.randomUUID();
      const now = spec.now ?? Date.now();
      const state = spec.state ?? "open";
      const closesAt =
        state === "open"
          ? new Date(now + (spec.closesInMs ?? DAY))
          : new Date(now - MINUTE);
      const title = spec.title ?? "Where are we eating on Friday?";
      const creatorName = spec.creatorName ?? "Casey Tester";
      const optionSpecs = (spec.options ?? ["Tacos", "Ramen", "Burgers"]).map(
        (option) => (typeof option === "string" ? { label: option } : option),
      );

      const optionRows: NewOption[] = [];
      const voteRows: NewVote[] = [];
      const optionIds: Record<string, string> = {};
      const voters: SeededPoll["voters"] = [];

      for (const [displayOrder, option] of optionSpecs.entries()) {
        const optionId = crypto.randomUUID();
        optionIds[option.label] = optionId;
        optionRows.push({
          id: optionId,
          pollId: id,
          label: option.label,
          displayOrder,
          source: option.suggestedBy ? "suggestion" : "creator",
          suggestionStatus: option.suggestedBy
            ? (option.suggestionStatus ?? "approved")
            : null,
          suggestedByName: option.suggestedBy ?? null,
          suggestedByAvatar: option.suggestedBy
            ? avatarFor(option.suggestedBy)
            : null,
          suggestedByToken: option.suggestedBy
            ? `e2e-suggester-${optionId}`
            : null,
        });

        const backers = Array.isArray(option.votes)
          ? option.votes
          : Array.from({ length: option.votes ?? 0 }, () => null);
        for (const backer of backers) {
          const index = voters.length;
          const name = backer ?? NAMES[index] ?? `Voter ${index + 1}`;
          const token = `e2e-voter-${id}-${index + 1}`;
          voters.push({ name, token, optionLabel: option.label });
          voteRows.push({
            id: crypto.randomUUID(),
            pollId: id,
            optionId,
            voterName: name,
            voterAvatar: avatarFor(name, index),
            voterToken: token,
            castAt: castWithinLastHourOldestFirst(now, index),
          });
        }
      }

      const insertPoll = db.insert(polls).values({
        id,
        creatorId: spec.creatorId ?? null,
        creatorName,
        creatorAvatar: avatarFor(creatorName, 1),
        title,
        type: spec.type ?? "single",
        maxChoices: spec.maxChoices ?? 1,
        suggestionsEnabled: spec.suggestionsEnabled ?? true,
        status: state === "settled" ? "settled" : "open",
        createdAt: new Date(now - 2 * DAY),
        closesAt,
        settledAt: state === "settled" ? closesAt : null,
        shareUrl: new URL(`/p/${id}`, baseURL).toString(),
      });
      const insertOptions = db.insert(options).values(optionRows);
      await (voteRows.length
        ? db.batch([
            insertPoll,
            insertOptions,
            db.insert(votes).values(voteRows),
          ])
        : db.batch([insertPoll, insertOptions]));
      created.push(id);

      return {
        id,
        title,
        votePath: `/p/${id}`,
        creatorPath: `/polls/${id}`,
        optionIds,
        voters,
      };
    });

    if (created.length) {
      await db.delete(polls).where(inArray(polls.id, created));
    }
  },

  asVoter: async ({ context }, use) => {
    await use(async (pollId, token) => {
      await context.addInitScript(
        ([key, value]) => localStorage.setItem(key, value),
        [`tiebreak:voter:${pollId}`, token] as const,
      );
    });
  },

  stubAvatars: [
    async ({ context }, use) => {
      await context.route("https://api.dicebear.com/**", (route) =>
        route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="3" fill="#38261a"/></svg>',
        }),
      );
      await use(undefined);
    },
    { auto: true },
  ],
});
