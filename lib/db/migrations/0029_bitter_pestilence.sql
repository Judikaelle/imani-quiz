ALTER TABLE `duel_answer` ADD `choice` text;--> statement-breakpoint
ALTER TABLE `duel_session` ADD `reveal_index` integer DEFAULT 0 NOT NULL;