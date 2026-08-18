CREATE TABLE `duel_match` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`host_username` text NOT NULL,
	`guest_username` text,
	`format` text NOT NULL,
	`themes` text NOT NULL,
	`mode` text DEFAULT 'qcm' NOT NULL,
	`timer_seconds` integer DEFAULT 15 NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `duel_match_code_unique` ON `duel_match` (`code`);--> statement-breakpoint
ALTER TABLE `duel_session` ADD `match_id` text REFERENCES duel_match(id);--> statement-breakpoint
ALTER TABLE `duel_session` ADD `match_round` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `duel_session_match_round` ON `duel_session` (`match_id`,`match_round`);