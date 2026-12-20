/**
 * Ce que seul Debug › Contenu montre, et qui charge le catalogue des dessins :
 * plus de quatre cents fichiers, inutiles aux autres onglets. La page ne
 * l'importe donc qu'à l'ouverture de celui-ci, jamais en tête de fichier
 * (gardé par lib/debug/reveil.test.ts).
 */
export { ProgressionDuCorpus } from "./progression-du-corpus";
export { QuestionsTable } from "./questions-table";
export { RevueDesDessins } from "./revue-des-dessins";
export { chargerLaProgression, resteDemande } from "@/lib/debug/progression";
export { chargerLaRevueDesDessins } from "@/lib/debug/revue-des-dessins";
