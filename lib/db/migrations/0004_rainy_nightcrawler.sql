CREATE TABLE `quiz_session` (
	`id` text PRIMARY KEY NOT NULL,
	`theme` text,
	`score` integer NOT NULL,
	`total` integer NOT NULL,
	`completed_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
ALTER TABLE `quiz_attempt` ADD `session_id` text NOT NULL REFERENCES quiz_session(id);--> statement-breakpoint
CREATE INDEX `quiz_attempt_session` ON `quiz_attempt` (`session_id`);