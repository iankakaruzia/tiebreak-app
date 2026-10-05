import { and, eq, sql } from "drizzle-orm";

import type { Database } from "./index";
import { type Avatar, options, polls } from "./schema/polls";

// The Neon HTTP driver has no interactive transactions (`db.transaction`
// throws). Writes here are either one batch or one guarded statement.

/** Create a poll and its options atomically. */
export async function insertPollWithOptions(
  db: Database,
  poll: typeof polls.$inferInsert,
  ballot: (typeof options.$inferInsert)[],
): Promise<void> {
  await db.batch([
    db.insert(polls).values(poll),
    db.insert(options).values(ballot),
  ]);
}

/** Settle an expired open poll once, using the database clock. */
export async function settlePollIfDue(
  db: Database,
  pollId: string,
): Promise<boolean> {
  const settled = await db
    .update(polls)
    .set({ status: "settled", settledAt: sql`now()` })
    .where(
      and(
        eq(polls.id, pollId),
        eq(polls.status, "open"),
        sql`${polls.closesAt} <= now()`,
      ),
    )
    .returning({ id: polls.id });

  return settled.length > 0;
}

/** End an open poll immediately. */
export async function endPoll(db: Database, pollId: string): Promise<boolean> {
  const settled = await db
    .update(polls)
    .set({ status: "settled", settledAt: sql`now()` })
    .where(and(eq(polls.id, pollId), eq(polls.status, "open")))
    .returning({ id: polls.id });

  return settled.length > 0;
}

/** Reopen a settled poll with a new future deadline. */
export async function reopenPoll(
  db: Database,
  pollId: string,
  closesAt: Date,
): Promise<boolean> {
  const reopened = await db
    .update(polls)
    .set({ status: "open", settledAt: null, closesAt })
    .where(and(eq(polls.id, pollId), eq(polls.status, "settled")))
    .returning({ id: polls.id });

  return reopened.length > 0;
}

/**
 * Cast a vote only while the poll is open, the option is on the ballot, and
 * this voter has not voted. Returns false when any of those no longer holds.
 * Casts from one voter on one poll are serialized by an advisory lock.
 */
export async function insertVote(
  db: Database,
  vote: {
    id: string;
    pollId: string;
    optionId: string;
    voterName: string;
    voterAvatar: Avatar;
    voterToken: string;
  },
): Promise<boolean> {
  // One batch is one transaction. The lock comes first so the insert's
  // snapshot starts after any earlier cast from this voter has committed.
  const [, result] = await db.batch([
    db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`${vote.pollId}:${vote.voterToken}`}, 0))`,
    ),
    db.execute(sql`
    insert into votes (
      id, poll_id, option_id, voter_name, voter_avatar, voter_token, cast_at
    )
    select
      ${vote.id}, p.id, o.id, ${vote.voterName},
      ${JSON.stringify(vote.voterAvatar)}::jsonb, ${vote.voterToken}, now()
    from polls p
    join options o on o.poll_id = p.id
    where p.id = ${vote.pollId}
      and o.id = ${vote.optionId}
      and p.status = 'open'
      and p.closes_at > now()
      and (o.source = 'creator' or o.suggestion_status = 'approved')
      and not exists (
        select 1 from votes v
        where v.poll_id = p.id and v.voter_token = ${vote.voterToken}
      )
    returning id
  `),
  ]);

  return result.rows.length > 0;
}
