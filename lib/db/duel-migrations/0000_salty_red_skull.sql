CREATE TABLE `duel_answer` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`duel_session_id` text NOT NULL,
	`username` text NOT NULL,
	`question_id` text NOT NULL,
	`correct` integer NOT NULL,
	`choice` text,
	`confidence` text,
	`answered_at_ms` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`duel_session_id`) REFERENCES `duel_session`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `duel_answer_session` ON `duel_answer` (`duel_session_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `duel_answer_unique` ON `duel_answer` (`duel_session_id`,`username`,`question_id`);--> statement-breakpoint
CREATE TABLE `duel_match` (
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
CREATE UNIQUE INDEX `duel_match_code_unique` ON `duel_match` (`code`);--> statement-breakpoint
CREATE TABLE `duel_session` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`host_username` text NOT NULL,
	`guest_username` text,
	`match_id` text,
	`match_round` integer,
	`question_ids` text NOT NULL,
	`mode` text DEFAULT 'qcm' NOT NULL,
	`timer_seconds` integer DEFAULT 15 NOT NULL,
	`theme` text,
	`status` text DEFAULT 'waiting' NOT NULL,
	`current_index` integer DEFAULT 0 NOT NULL,
	`question_started_at` integer,
	`host_ready` integer DEFAULT false NOT NULL,
	`guest_ready` integer DEFAULT false NOT NULL,
	`host_avatar` text,
	`guest_avatar` text,
	`reveal_index` integer DEFAULT 0 NOT NULL,
	`reveal_started_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`match_id`) REFERENCES `duel_match`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `duel_session_code_unique` ON `duel_session` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `duel_session_match_round` ON `duel_session` (`match_id`,`match_round`);