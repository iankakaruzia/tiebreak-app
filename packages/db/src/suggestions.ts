import { and, eq, sql } from "drizzle-orm";

import type { Database } from "./index";
import { type Avatar, type Option, options } from "./schema/polls";

export type SuggestionStatus = NonNullable<Option["suggestionStatus"]>;

/** Insert a pending suggestion only while the poll still accepts it. */
export async function insertPendingSuggestion(
  db: Database,
  suggestion: {
    id: string;
    pollId: string;
    label: string;
    suggestedByName: string;
    suggestedByAvatar: Avatar;
    suggestedByToken: string;
  },
): Promise<boolean> {
  const result = await db.execute(sql`
    insert into options (
      id, poll_id, label, source, display_order, suggestion_status,
      suggested_by_name, suggested_by_avatar, suggested_by_token
    )
    select
      ${suggestion.id}, p.id, ${suggestion.label}, 'suggestion'::option_source,
      coalesce((select max(o.display_order) from options o where o.poll_id = p.id), -1) + 1,
      'pending'::suggestion_status,
      ${suggestion.suggestedByName},
      ${JSON.stringify(suggestion.suggestedByAvatar)}::jsonb,
      ${suggestion.suggestedByToken}
    from polls p
    where p.id = ${suggestion.pollId}
      and p.status = 'open'
      and p.closes_at > now()
      and p.suggestions_enabled
      and not exists (
        select 1 from options o
        where o.poll_id = p.id
          and lower(btrim(o.label)) = lower(btrim(${suggestion.label}))
          and (o.source = 'creator' or o.suggestion_status in ('pending', 'approved'))
      )
    returning id
  `);

  return result.rows.length > 0;
}

/** Move a suggestion between statuses only if it is still in `from`. */
export async function transitionSuggestion(
  db: Database,
  transition: {
    pollId: string;
    optionId: string;
    from: SuggestionStatus;
    to: SuggestionStatus;
    requireOpenPoll: boolean;
  },
): Promise<boolean> {
  const moved = await db
    .update(options)
    .set({ suggestionStatus: transition.to })
    .where(
      and(
        eq(options.id, transition.optionId),
        eq(options.pollId, transition.pollId),
        eq(options.suggestionStatus, transition.from),
        transition.requireOpenPoll
          ? sql`exists (select 1 from polls p where p.id = ${transition.pollId} and p.status = 'open' and p.closes_at > now())`
          : undefined,
      ),
    )
    .returning({ id: options.id });

  return moved.length > 0;
}
