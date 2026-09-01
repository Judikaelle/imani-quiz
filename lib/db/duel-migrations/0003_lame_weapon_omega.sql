CREATE TABLE `app_error` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`username` text NOT NULL,
	`ou` text NOT NULL,
	`message` text NOT NULL,
	`digest` text,
	`pile` text,
	`agent` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `app_error_recent` ON `app_error` (`created_at`);