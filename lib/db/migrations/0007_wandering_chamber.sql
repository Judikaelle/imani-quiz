CREATE TABLE `oeuvre` (
	`document_id` text PRIMARY KEY NOT NULL,
	`medium` text NOT NULL,
	`status` text NOT NULL,
	`rating` integer,
	`completed_at` integer,
	FOREIGN KEY (`document_id`) REFERENCES `document`(`id`) ON UPDATE no action ON DELETE cascade
);
