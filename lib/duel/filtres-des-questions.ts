import type { QuestionRencontree } from "@/lib/duel/history";
import { CONFIDENCE_RANK } from "@/lib/quiz/confidence";

/**
 * Les filtres de l'onglet Questions (components/historique/questions-rencontrees.tsx).
 *
 * Hors du composant, qui est un module client : la page serveur valide le
 * `?filtre=` de l'adresse avec cette liste, et un module client n'exporte côté
 * serveur que des références — la liste y était introuvable, et l'onglet
 * cassait.
 */
export const FILTRES_DES_QUESTIONS = [
  { id: "toutes", label: "Toutes" },
  { id: "ratees", label: "Mes erreurs" },
  { id: "a-revoir", label: "À revoir" },
  { id: "repetees", label: "Répétées" },
  { id: "assurees", label: "Annoncées haut" },
] as const;

export type FiltreDesQuestions = (typeof FILTRES_DES_QUESTIONS)[number]["id"];

/** Le filtre demandé par l'adresse, s'il existe ; « Toutes » sinon. */
export const filtreDe = (brut: string | undefined): FiltreDesQuestions => FILTRES_DES_QUESTIONS.find((f) => f.id === brut)?.id ?? "toutes";

/**
 * Une erreur commise en s'avançant — « J'y crois » ou mieux : une croyance
 * fausse, la plus coûteuse, qui ne se corrige pas toute seule.
 */
export const erreurAssuree = (q: Pick<QuestionRencontree, "derniereErreur">) => {
  const c = q.derniereErreur?.confidence;
  return !!c && CONFIDENCE_RANK[c] >= 3;
};

export function gardeDuFiltre(q: Pick<QuestionRencontree, "ratees" | "derniere" | "derniereErreur">, filtre: FiltreDesQuestions): boolean {
  if (filtre === "ratees") return q.ratees > 0;
  if (filtre === "a-revoir") return !q.derniere.correct;
  if (filtre === "repetees") return q.ratees > 1;
  if (filtre === "assurees") return erreurAssuree(q);
  return true;
}
