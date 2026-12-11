CREATE TABLE `retour_joueur` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pseudo` text NOT NULL,
	`username` text,
	`message` text NOT NULL,
	`page` text,
	`langue` text,
	`version` text,
	`traite_le` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `retour_joueur_recent` ON `retour_joueur` (`created_at`);