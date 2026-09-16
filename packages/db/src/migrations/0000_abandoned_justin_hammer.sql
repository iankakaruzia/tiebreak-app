CREATE TYPE "public"."option_source" AS ENUM('creator', 'suggestion');--> statement-breakpoint
CREATE TYPE "public"."poll_status" AS ENUM('open', 'settled');--> statement-breakpoint
CREATE TYPE "public"."poll_type" AS ENUM('single', 'multi');--> statement-breakpoint
CREATE TYPE "public"."suggestion_status" AS ENUM('pending', 'approved', 'declined');--> statement-breakpoint
CREATE TABLE "options" (
	"id" text PRIMARY KEY NOT NULL,
	"poll_id" text NOT NULL,
	"label" text NOT NULL,
	"source" "option_source" NOT NULL,
	"display_order" integer NOT NULL,
	"suggestion_status" "suggestion_status",
	"suggested_by_name" text,
	"suggested_by_avatar" jsonb
);
--> statement-breakpoint
CREATE TABLE "polls" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text,
	"creator_name" text NOT NULL,
	"creator_avatar" jsonb NOT NULL,
	"title" text NOT NULL,
	"type" "poll_type" NOT NULL,
	"max_choices" integer NOT NULL,
	"suggestions_enabled" boolean NOT NULL,
	"status" "poll_status" NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"closes_at" timestamp with time zone NOT NULL,
	"settled_at" timestamp with time zone,
	"share_url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" text PRIMARY KEY NOT NULL,
	"poll_id" text NOT NULL,
	"option_id" text NOT NULL,
	"voter_name" text NOT NULL,
	"voter_avatar" jsonb NOT NULL,
	"voter_token" text NOT NULL,
	"cast_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "options" ADD CONSTRAINT "options_poll_id_polls_id_fk" FOREIGN KEY ("poll_id") REFERENCES "public"."polls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "polls" ADD CONSTRAINT "polls_creator_id_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_poll_id_polls_id_fk" FOREIGN KEY ("poll_id") REFERENCES "public"."polls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_option_id_options_id_fk" FOREIGN KEY ("option_id") REFERENCES "public"."options"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "options_poll_id_idx" ON "options" USING btree ("poll_id");--> statement-breakpoint
CREATE INDEX "polls_creator_id_idx" ON "polls" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "votes_poll_id_idx" ON "votes" USING btree ("poll_id");--> statement-breakpoint
CREATE INDEX "votes_option_id_idx" ON "votes" USING btree ("option_id");--> statement-breakpoint
CREATE UNIQUE INDEX "votes_poll_id_voter_token_uidx" ON "votes" USING btree ("poll_id","voter_token");
