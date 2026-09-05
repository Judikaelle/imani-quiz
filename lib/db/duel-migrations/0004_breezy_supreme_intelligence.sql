CREATE TABLE `solo_answer` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`solo_session_id` text NOT NULL,
	`question_id` text NOT NULL,
	`correct` integer NOT NULL,
	`choice` text,
	`confidence` text,
	`answered_at_ms` integer NOT NULL,
	`staked_at_ms` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`solo_session_id`) REFERENCES `solo_session`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `solo_answer_question` ON `solo_answer` (`solo_session_id`,`question_id`);--> statement-breakpoint
CREATE TABLE `solo_session` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`question_ids` text NOT NULL,
	`theme` text,
	`timer_seconds` integer DEFAULT 15 NOT NULL,
	`current_index` integer DEFAULT 0 NOT NULL,
	`question_started_at` integer,
	`finished_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `solo_session_recent` ON `solo_session` (`username`,`created_at`);