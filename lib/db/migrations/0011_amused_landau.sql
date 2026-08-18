CREATE TABLE `oeuvre_collection` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`medium` text,
	`status` text,
	`rating_min` integer,
	`sort` text DEFAULT 'completed' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
