import "varlock/auto-load";

import { inArray } from "drizzle-orm";

import { createDb } from "./index";
import { options, polls, votes } from "./schema/polls";
import { buildSeedRows } from "./seed-data";

/** Replace the reserved fixture polls without touching creator-created polls. */
export async function seed(now?: Date) {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to seed the database");
  }

  const db = createDb({ DATABASE_URL: databaseUrl });
  const rows = buildSeedRows(now);
  const fixturePollIds = rows.polls.map((poll) => poll.id);

  await db.batch([
    db.delete(polls).where(inArray(polls.id, fixturePollIds)),
    db.insert(polls).values(rows.polls),
    db.insert(options).values(rows.options),
    db.insert(votes).values(rows.votes),
  ]);

  return {
    polls: rows.polls.length,
    options: rows.options.length,
    votes: rows.votes.length,
  };
}

if (import.meta.main) {
  seed()
    .then((counts) => {
      console.log(
        `Seeded ${counts.polls} polls, ${counts.options} options, and ${counts.votes} votes.`,
      );
    })
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
}
