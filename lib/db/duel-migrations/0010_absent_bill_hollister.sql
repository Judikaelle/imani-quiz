ALTER TABLE `partie` ADD `mode_de_jeu` text DEFAULT 'classique' NOT NULL;--> statement-breakpoint
ALTER TABLE `partie` ADD `vies_initiales` integer;--> statement-breakpoint
ALTER TABLE `partie_joueur` ADD `vies` integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE `partie_joueur` ADD `elimine_au_tour` integer;