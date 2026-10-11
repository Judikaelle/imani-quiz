CREATE TABLE `figure_joueur` (
	`username` text PRIMARY KEY NOT NULL,
	`figure` text NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
