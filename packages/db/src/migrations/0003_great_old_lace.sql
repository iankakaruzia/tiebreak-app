DROP INDEX "votes_poll_id_voter_token_uidx";--> statement-breakpoint
CREATE UNIQUE INDEX "votes_poll_id_option_id_voter_token_uidx" ON "votes" USING btree ("poll_id","option_id","voter_token");