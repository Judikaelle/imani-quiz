CREATE TABLE `astuce_de_lot` (
	`question_id` text PRIMARY KEY NOT NULL,
	`lot` integer NOT NULL,
	`decision` text,
	`astuce` text,
	`information` text,
	`username` text NOT NULL,
	`decidee_le` integer,
	`appliquee_le` integer
);
