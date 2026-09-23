CREATE TABLE `partie_match` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`host_username` text NOT NULL,
	`max_rounds` integer DEFAULT 3 NOT NULL,
	`round_questions` integer DEFAULT 5 NOT NULL,
	`themes` text NOT NULL,
	`mode` text DEFAULT 'qcm' NOT NULL,
	`timer_seconds` integer DEFAULT 15 NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `partie_match_code_unique` ON `partie_match` (`code`);--> statement-breakpoint
CREATE TABLE `partie_match_joueur` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`match_id` text NOT NULL,
	`username` text NOT NULL,
	`avatar` text,
	`abandonne` integer DEFAULT false NOT NULL,
	`joined_at_ms` integer NOT NULL,
	FOREIGN KEY (`match_id`) REFERENCES `partie_match`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `partie_match_joueur_unique` ON `partie_match_joueur` (`match_id`,`username`);--> statement-breakpoint
ALTER TABLE `partie` ADD `match_id` text REFERENCES partie_match(id);--> statement-breakpoint
ALTER TABLE `partie` ADD `match_round` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `partie_match_round` ON `partie` (`match_id`,`match_round`);