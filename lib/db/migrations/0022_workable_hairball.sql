CREATE TABLE `duel_answer` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`duel_session_id` text NOT NULL,
	`username` text NOT NULL,
	`question_id` text NOT NULL,
	`correct` integer NOT NULL,
	`answered_at_ms` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`duel_session_id`) REFERENCES `duel_session`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `duel_answer_session` ON `duel_answer` (`duel_session_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `duel_answer_unique` ON `duel_answer` (`duel_session_id`,`username`,`question_id`);--> statement-breakpoint
CREATE TABLE `duel_session` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`host_username` text NOT NULL,
	`guest_username` text,
	`question_ids` text NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`current_index` integer DEFAULT 0 NOT NULL,
	`question_started_at` integer,
	`host_ready` integer DEFAULT false NOT NULL,
	`guest_ready` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `duel_session_code_unique` ON `duel_session` (`code`);