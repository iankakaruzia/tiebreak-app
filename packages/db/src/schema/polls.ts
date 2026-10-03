import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

export type Avatar = {
  seed: string;
  tint: string;
};

export const pollStatus = pgEnum("poll_status", ["open", "settled"]);
export const pollType = pgEnum("poll_type", ["single", "multi"]);
export const optionSource = pgEnum("option_source", ["creator", "suggestion"]);
export const suggestionStatus = pgEnum("suggestion_status", [
  "pending",
  "approved",
  "declined",
]);

export const polls = pgTable(
  "polls",
  {
    id: text("id").primaryKey(),
    creatorId: text("creator_id").references(() => user.id, {
      onDelete: "set null",
    }),
    creatorName: text("creator_name").notNull(),
    creatorAvatar: jsonb("creator_avatar").$type<Avatar>().notNull(),
    title: text("title").notNull(),
    type: pollType("type").notNull(),
    maxChoices: integer("max_choices").notNull(),
    suggestionsEnabled: boolean("suggestions_enabled").notNull(),
    status: pollStatus("status").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    closesAt: timestamp("closes_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    settledAt: timestamp("settled_at", {
      withTimezone: true,
      mode: "date",
    }),
    shareUrl: text("share_url").notNull(),
  },
  (table) => [
    index("polls_creator_id_idx").on(table.creatorId),
    check("polls_max_choices_check", sql`max_choices > 0`),
    check(
      "polls_settlement_state_check",
      sql`((status = 'open' AND settled_at IS NULL) OR (status = 'settled' AND settled_at IS NOT NULL))`,
    ),
    check(
      "polls_creator_avatar_shape_check",
      sql`(jsonb_typeof(creator_avatar) = 'object' AND jsonb_typeof(creator_avatar->'seed') = 'string' AND jsonb_typeof(creator_avatar->'tint') = 'string')`,
    ),
  ],
);

export const options = pgTable(
  "options",
  {
    id: text("id").primaryKey(),
    pollId: text("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    source: optionSource("source").notNull(),
    displayOrder: integer("display_order").notNull(),
    suggestionStatus: suggestionStatus("suggestion_status"),
    suggestedByName: text("suggested_by_name"),
    suggestedByAvatar: jsonb("suggested_by_avatar").$type<Avatar>(),
    suggestedByToken: text("suggested_by_token"),
  },
  (table) => [
    index("options_poll_id_idx").on(table.pollId),
    uniqueIndex("options_poll_id_id_uidx").on(table.pollId, table.id),
    uniqueIndex("options_one_pending_per_voter_uidx")
      .on(table.pollId, table.suggestedByToken)
      .where(sql`suggestion_status = 'pending'`),
    check(
      "options_suggestion_fields_check",
      sql`((source = 'creator' AND suggestion_status IS NULL AND suggested_by_name IS NULL AND suggested_by_avatar IS NULL) OR (source = 'suggestion' AND suggestion_status IS NOT NULL AND suggested_by_name IS NOT NULL AND suggested_by_avatar IS NOT NULL))`,
    ),
    check(
      "options_suggested_avatar_shape_check",
      sql`(suggested_by_avatar IS NULL OR (jsonb_typeof(suggested_by_avatar) = 'object' AND jsonb_typeof(suggested_by_avatar->'seed') = 'string' AND jsonb_typeof(suggested_by_avatar->'tint') = 'string'))`,
    ),
  ],
);

export const votes = pgTable(
  "votes",
  {
    id: text("id").primaryKey(),
    pollId: text("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    optionId: text("option_id")
      .notNull()
      .references(() => options.id, { onDelete: "cascade" }),
    voterName: text("voter_name").notNull(),
    voterAvatar: jsonb("voter_avatar").$type<Avatar>().notNull(),
    voterToken: text("voter_token").notNull(),
    castAt: timestamp("cast_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
  },
  (table) => [
    index("votes_poll_id_idx").on(table.pollId),
    index("votes_option_id_idx").on(table.optionId),
    uniqueIndex("votes_poll_id_option_id_voter_token_uidx").on(
      table.pollId,
      table.optionId,
      table.voterToken,
    ),
    foreignKey({
      columns: [table.pollId, table.optionId],
      foreignColumns: [options.pollId, options.id],
      name: "votes_poll_id_option_id_options_poll_id_id_fk",
    }),
    check(
      "votes_voter_avatar_shape_check",
      sql`(jsonb_typeof(voter_avatar) = 'object' AND jsonb_typeof(voter_avatar->'seed') = 'string' AND jsonb_typeof(voter_avatar->'tint') = 'string')`,
    ),
  ],
);

export const pollsRelations = relations(polls, ({ one, many }) => ({
  creator: one(user, {
    fields: [polls.creatorId],
    references: [user.id],
  }),
  options: many(options),
  votes: many(votes),
}));

export const optionsRelations = relations(options, ({ one, many }) => ({
  poll: one(polls, {
    fields: [options.pollId],
    references: [polls.id],
  }),
  votes: many(votes),
}));

export const votesRelations = relations(votes, ({ one }) => ({
  poll: one(polls, {
    fields: [votes.pollId],
    references: [polls.id],
  }),
  option: one(options, {
    fields: [votes.optionId],
    references: [options.id],
  }),
}));

export type Poll = typeof polls.$inferSelect;
export type NewPoll = typeof polls.$inferInsert;
export type Option = typeof options.$inferSelect;
export type NewOption = typeof options.$inferInsert;
export type Vote = typeof votes.$inferSelect;
export type NewVote = typeof votes.$inferInsert;
