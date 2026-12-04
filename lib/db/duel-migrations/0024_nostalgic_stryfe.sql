ALTER TABLE `partie` ADD `langue` text DEFAULT 'fr' NOT NULL;--> statement-breakpoint
ALTER TABLE `partie_match` ADD `langue` text DEFAULT 'fr' NOT NULL;--> statement-breakpoint
ALTER TABLE `solo_session` ADD `langue` text DEFAULT 'fr' NOT NULL;