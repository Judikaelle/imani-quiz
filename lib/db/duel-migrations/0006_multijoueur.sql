CREATE TABLE `partie` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`host_username` text NOT NULL,
	`question_ids` text NOT NULL,
	`mode` text DEFAULT 'qcm' NOT NULL,
	`timer_seconds` integer DEFAULT 15 NOT NULL,
	`theme` text,
	`status` text DEFAULT 'waiting' NOT NULL,
	`current_index` integer DEFAULT 0 NOT NULL,
	`question_started_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `partie_code_unique` ON `partie` (`code`);--> statement-breakpoint
CREATE TABLE `partie_joueur` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`partie_id` text NOT NULL,
	`username` text NOT NULL,
	`avatar` text,
	`abandonne` integer DEFAULT false NOT NULL,
	`joined_at_ms` integer NOT NULL,
	FOREIGN KEY (`partie_id`) REFERENCES `partie`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `partie_joueur_unique` ON `partie_joueur` (`partie_id`,`username`);--> statement-breakpoint
CREATE TABLE `partie_reponse` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`partie_id` text NOT NULL,
	`username` text NOT NULL,
	`question_id` text NOT NULL,
	`correct` integer NOT NULL,
	`choice` text,
	`confidence` text,
	`answered_at_ms` integer NOT NULL,
	`staked_at_ms` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`partie_id`) REFERENCES `partie`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `partie_reponse_partie` ON `partie_reponse` (`partie_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `partie_reponse_unique` ON `partie_reponse` (`partie_id`,`username`,`question_id`);