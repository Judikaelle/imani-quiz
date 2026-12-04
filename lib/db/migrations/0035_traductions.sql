-- Les questions dans une autre langue que le français (4 décembre 2026) :
-- une ligne par question et par langue, à part de quiz_question. Écrite à la
-- main, comme 0034 : le cliché de drizzle-kit pour ce dossier date d'avant la
-- séparation des deux bases, et générer depuis schema.ts y verserait les
-- tables de jeu.
CREATE TABLE `question_traduction` (
	`question_id` text NOT NULL,
	`langue` text NOT NULL,
	`statut` text NOT NULL,
	`raison` text,
	`question` text NOT NULL,
	`choices` text,
	`answer` text NOT NULL,
	`choice_notes` text,
	`explanation` text,
	`mnemonic` text,
	`lot` text NOT NULL,
	`maj_le` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`question_id`, `langue`),
	FOREIGN KEY (`question_id`) REFERENCES `quiz_question`(`id`) ON UPDATE no action ON DELETE cascade
);
