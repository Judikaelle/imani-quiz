import { type Dictionnaire, fr } from "@/lib/i18n/fr";

/**
 * Ce que coûte de quitter une séance d'entraînement, dit dans la confirmation
 * « Quitter la partie ? » de la barre système.
 *
 * Sans rien de déclaré, la barre annonçait « Tu la quittes ; elle continue
 * sans toi » — la phrase des parties à plusieurs, qui n'a pas de sens ici :
 * personne ne continue. La séance reste ouverte, et l'Entraînement la propose
 * « à reprendre ». Seule se perd la question en cours, si elle tourne
 * encore : son chrono court sans nous, et elle se corrigera sans réponse.
 *
 * Pur, sans écran : importable d'un test.
 */
export function departDeSeance(enQuestion: boolean, t: Dictionnaire = fr): string {
  return enQuestion ? t.solo.depart.enQuestion : t.solo.depart.entreQuestions;
}
