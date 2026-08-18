ALTER TABLE `quiz_question` ADD `fact_check` text DEFAULT 'unverified' NOT NULL;--> statement-breakpoint
ALTER TABLE `quiz_question` ADD `fact_check_note` text;