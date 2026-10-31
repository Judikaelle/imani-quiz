CREATE TABLE `album_partie` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`username` text NOT NULL,
	`partie_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `album_partie_unique` ON `album_partie` (`username`,`partie_id`);--> statement-breakpoint
CREATE TABLE `autocollant_gagne` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`username` text NOT NULL,
	`partie_id` text NOT NULL,
	`rang` integer NOT NULL,
	`question_id` text NOT NULL,
	`titre` text NOT NULL,
	`rarete` text NOT NULL,
	`theme` text,
	`quand_ms` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `autocollant_gagne_unique` ON `autocollant_gagne` (`username`,`partie_id`,`rang`);