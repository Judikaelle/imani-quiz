CREATE TABLE `question_retouche` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` text NOT NULL,
	`username` text NOT NULL,
	`changements` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `question_retouche_question` ON `question_retouche` (`question_id`,`created_at`);