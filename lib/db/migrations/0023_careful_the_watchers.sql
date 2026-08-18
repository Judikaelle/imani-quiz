ALTER TABLE `duel_session` ADD `mode` text DEFAULT 'qcm' NOT NULL;--> statement-breakpoint
ALTER TABLE `duel_session` ADD `timer_seconds` integer DEFAULT 15 NOT NULL;--> statement-breakpoint
ALTER TABLE `duel_session` ADD `theme` text;