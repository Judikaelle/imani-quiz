CREATE TABLE `tentative` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`cle` text NOT NULL,
	`quand_ms` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `tentative_cle_quand` ON `tentative` (`cle`,`quand_ms`);--> statement-breakpoint
CREATE INDEX `tentative_quand` ON `tentative` (`quand_ms`);--> statement-breakpoint
CREATE INDEX `duel_answer_joueur` ON `duel_answer` (`username`);--> statement-breakpoint
CREATE INDEX `duel_session_recente` ON `duel_session` (`created_at`);--> statement-breakpoint
CREATE INDEX `duel_session_hote` ON `duel_session` (`host_username`);--> statement-breakpoint
CREATE INDEX `duel_session_invite` ON `duel_session` (`guest_username`);--> statement-breakpoint
CREATE INDEX `partie_recente` ON `partie` (`created_at`);--> statement-breakpoint
CREATE INDEX `partie_salon_ouvert` ON `partie` (`status`,`mode_de_jeu`,`created_at`);--> statement-breakpoint
CREATE INDEX `partie_reponse_question` ON `partie_reponse` (`partie_id`,`question_id`);