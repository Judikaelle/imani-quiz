"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getSessionUsername } from "@/lib/auth/session";
import { langueDeLaRequete } from "@/lib/i18n/serveur";
import { adresseDe } from "@/lib/securite/limites";
import { refusDeCreation } from "@/lib/securite/quota";
import { listQuestionsRencontrees } from "@/lib/duel/history";
import type { Confidence } from "@/lib/quiz/confidence";
import { type RefusDeCreation, SEANCE_VIDE, SeanceVide, SESSION_EXPIREE, TROP_DE_CREATIONS } from "@/lib/solo/echec-de-creation";
import { type Rythme, rythmeRecevable } from "@/lib/solo/rythme";
import {
  abandonnerSolo,
  creerSeance,
  creerSeanceSurQuestions,
  engagerSolo,
  lireSeance,
  pauseSolo,
  repondreSolo,
  reprendreSolo,
  suivanteSolo,
} from "@/lib/solo/queries";

/**
 * Les gestes d'une séance d'entraînement.
 *
 * Chacune vérifie la session : une action serveur est une adresse comme une
 * autre, et une séance n'appartient qu'à qui la joue — c'est ce que la clause
 * sur `username` garantit en aval, dans lib/solo/queries.ts.
 */
async function joueur(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Aucune session ouverte.");
  return username;
}

/**
 * Ouvre une séance, ou dit pourquoi elle ne s'ouvre pas.
 *
 * Les causes connues reviennent en refus et non en exception : Next masque en
 * production le message d'une action qui lève, et l'écran disait alors
 * « essaie un autre réglage » à une session expirée (voir
 * lib/solo/echec-de-creation.ts).
 */
export async function creerSeanceAction(options: {
  count: number;
  theme: string | null;
  rythme?: Rythme;
}): Promise<{ refus: RefusDeCreation } | undefined> {
  const username = await getSessionUsername();
  if (!username) return { refus: SESSION_EXPIREE };
  // Voir lib/securite/quota.ts : le quota ne dit pas pourquoi, l'écran le met en phrase.
  const refus = await refusDeCreation(username, adresseDe(await headers()));
  if (refus) return { refus: TROP_DE_CREATIONS };
  let id: string;
  try {
    // Le rythme vient du navigateur : rythmeRecevable le ramène aux crans proposés.
    const { tempsDeReponse, lecture } = rythmeRecevable(options.rythme);
    ({ id } = await creerSeance(username, {
      count: options.count,
      theme: options.theme,
      timerSeconds: tempsDeReponse,
      lecture,
      // La langue de l'interface au moment d'ouvrir la séance : toute la
      // séance s'y joue, et s'y relit.
      langue: await langueDeLaRequete(),
    }));
  } catch (e) {
    if (e instanceof SeanceVide) return { refus: SEANCE_VIDE };
    throw e;
  }
  redirect(`/solo/${id}`);
}

/**
 * Ouvre une séance sur des questions déjà rencontrées, depuis l'onglet
 * Questions de l'Historique — ratées ou non : on retient aussi en se
 * rappelant ce qu'on avait trouvé.
 *
 * Les identifiants viennent du navigateur, donc on ne les croit pas sur
 * parole : seules les questions que cette personne a réellement rencontrées
 * sont retenues. Sans ce filtre, l'adresse d'une question suffirait à se
 * composer une séance sur mesure — bénin ici, mais c'est la porte qu'on
 * laisse ouverte qui finit par servir.
 */
export async function rejouerQuestionsAction(
  questionIds: string[],
  rythme?: Rythme,
): Promise<{ id: string } | { refus: RefusDeCreation }> {
  const username = await joueur();
  // Une séance comme une autre : le quota compte (lib/securite/quota-partout.test.ts).
  if (await refusDeCreation(username, adresseDe(await headers()))) return { refus: TROP_DE_CREATIONS };
  if (!Array.isArray(questionIds)) return { refus: SEANCE_VIDE };
  const siennes = new Set((await listQuestionsRencontrees(username)).map((q) => q.questionId));
  const retenues = questionIds.filter((id) => siennes.has(id));
  if (retenues.length === 0) throw new Error("Aucune question à rejouer.");
  const { tempsDeReponse, lecture } = rythmeRecevable(rythme);
  return creerSeanceSurQuestions(username, retenues, { timerSeconds: tempsDeReponse, lecture, langue: await langueDeLaRequete() });
}

export async function repondreSoloAction(id: string, questionId: string, choice: string, annonceMs?: number) {
  await repondreSolo(id, await joueur(), questionId, choice, annonceMs);
  return lireSeance(id, await joueur());
}

export async function engagerSoloAction(id: string, questionId: string, confidence: Confidence, annonceMs?: number) {
  await engagerSolo(id, await joueur(), questionId, confidence, annonceMs);
  return lireSeance(id, await joueur());
}

export async function suivanteSoloAction(id: string, depuis?: number) {
  await suivanteSolo(id, await joueur(), typeof depuis === "number" ? depuis : undefined);
  const etat = await lireSeance(id, await joueur());
  // La séance finie doit paraître dans « Tes dernières séances » : sans ça, un
  // retour arrière rendait la page de configuration gardée en cache, d'avant
  // la séance (parcours de comportement du 2 décembre 2026).
  if (etat?.finie) revalidatePath("/solo");
  return etat;
}

export async function abandonnerSoloAction(id: string) {
  await abandonnerSolo(id, await joueur());
  revalidatePath("/solo");
  redirect(`/solo/${id}/recap`);
}

export async function relireSeanceAction(id: string) {
  return lireSeance(id, await joueur());
}

/** Le menu de pause s'ouvre sur une question qui court : son chrono s'arrête. */
export async function pauseSoloAction(id: string) {
  await pauseSolo(id, await joueur());
  return lireSeance(id, await joueur());
}

/** Le menu se referme — ou l'écran revient sur une séance restée en pause. */
export async function reprendreSoloAction(id: string) {
  await reprendreSolo(id, await joueur());
  return lireSeance(id, await joueur());
}
