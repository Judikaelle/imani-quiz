// Réexport historique : le moteur de duel appelait getDuelDb() depuis ici bien
// avant qu'il existe deux bases. La fonction vit désormais dans lib/db/client.ts,
// à côté de getDb(), puisque c'est le choix de connexion qui les distingue.
export { getDuelDb } from "@/lib/db/client";
export type { DrizzleDb } from "@/lib/db/client";
