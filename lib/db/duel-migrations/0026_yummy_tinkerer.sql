CREATE TABLE `etape_d_arrivee` (
	`visiteur` text NOT NULL,
	`etape` text NOT NULL,
	`quand_ms` integer NOT NULL,
	`appareil` text NOT NULL,
	`source` text NOT NULL,
	`langue` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `etape_d_arrivee_unique` ON `etape_d_arrivee` (`visiteur`,`etape`);--> statement-breakpoint
CREATE INDEX `etape_d_arrivee_quand` ON `etape_d_arrivee` (`quand_ms`);