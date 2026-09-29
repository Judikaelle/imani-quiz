CREATE TABLE `question_signalement` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`username` text NOT NULL,
	`question_id` text NOT NULL,
	`mode` text NOT NULL,
	`partie_id` text NOT NULL,
	`raison` text,
	`traite_le` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `question_signalement_unique` ON `question_signalement` (`username`,`question_id`,`partie_id`);--> statement-breakpoint
CREATE INDEX `question_signalement_recent` ON `question_signalement` (`created_at`);