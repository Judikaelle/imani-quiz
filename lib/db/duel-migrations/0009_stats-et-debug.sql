CREATE TABLE `stats_envoyees` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`genre` text NOT NULL,
	`partie_id` text NOT NULL,
	`username` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stats_envoyees_unique` ON `stats_envoyees` (`genre`,`partie_id`,`username`);--> statement-breakpoint
ALTER TABLE `duel_session` ADD `debug` integer DEFAULT false NOT NULL;