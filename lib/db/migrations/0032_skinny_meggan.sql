PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_duel_match` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`host_username` text NOT NULL,
	`guest_username` text,
	`format` text,
	`max_rounds` integer DEFAULT 3 NOT NULL,
	`round_questions` integer DEFAULT 5 NOT NULL,
	`themes` text NOT NULL,
	`mode` text DEFAULT 'qcm' NOT NULL,
	`timer_seconds` integer DEFAULT 15 NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_duel_match`("id", "code", "host_username", "guest_username", "format", "themes", "mode", "timer_seconds", "status", "created_at") SELECT "id", "code", "host_username", "guest_username", "format", "themes", "mode", "timer_seconds", "status", "created_at" FROM `duel_match`;--> statement-breakpoint
DROP TABLE `duel_match`;--> statement-breakpoint
ALTER TABLE `__new_duel_match` RENAME TO `duel_match`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `duel_match_code_unique` ON `duel_match` (`code`);