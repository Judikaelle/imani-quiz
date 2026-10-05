-- Deux colonnes que Hyphe a déjà sur sa base : elles n'arrivent ici que pour
-- les bases de contenu LOCALES (tests, parcours, démarrage rapide), que
-- lib/db/migrate.ts est seul à migrer. Écrite à la main : le cliché de
-- drizzle-kit pour ce dossier date d'avant la séparation des deux bases, et
-- générer depuis schema.ts y verserait les tables de jeu.
ALTER TABLE `quiz_question` ADD `difficulty` text;--> statement-breakpoint
ALTER TABLE `quiz_question` ADD `variantes` text;
