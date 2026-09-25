"use server";

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getSessionUsername } from "@/lib/auth/session";
import { peutDebugger } from "@/lib/debug/acces";
import { nomDeProfil } from "@/lib/reveal/nom-de-profil";
import { fusionner, type ReglageReveal } from "@/lib/reveal/reglage";

/**
 * Les profils de réglage du projecteur, sur le disque du dépôt.
 *
 * Un profil est un fichier de `profils-reveal/`, commité comme le reste : ce
 * que Tony règle un soir, Pierre l'a le lendemain, et on peut comparer deux
 * propositions en lisant leur diff. `actif.json` est celui que le jeu sert —
 * « Rendre actif » ne fait que le recopier.
 *
 * DEUX GARDES, ET IL EN FAUT DEUX.
 *
 * La première est celle du mode debug : une action serveur est une adresse
 * comme une autre, appelable sans passer par l'écran qui l'expose.
 *
 * La seconde interdit l'écriture hors du poste de développement. En
 * production le disque est celui d'une fonction serverless — éphémère, sans
 * dépôt derrière — et une écriture y serait au mieux perdue, au pire une
 * porte ouverte. Le Banc y reste consultable, ses boutons d'écriture non.
 */
const DOSSIER = join(process.cwd(), "profils-reveal");
const ACTIF = "actif";

async function garde(ecriture: boolean): Promise<void> {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) throw new Error("Réservé au mode debug.");
  if (ecriture && process.env.NODE_ENV === "production") {
    throw new Error("Les profils ne s'écrivent que sur un poste de développement.");
  }
}

/**
 * Les boutons d'écriture ont-ils un sens ici ?
 *
 * Le refus de `garde` suffit à protéger le disque, mais pas à informer : Next
 * masque en production le message d'une action qui lève, et l'on lisait une
 * erreur générique en anglais au lieu de la raison. Le panneau demande donc
 * d'abord, et grise ses boutons.
 */
export async function ecritureDesProfils(): Promise<boolean> {
  await garde(false);
  return process.env.NODE_ENV !== "production";
}

export interface ProfilListe {
  nom: string;
  base: string;
  actif: boolean;
}

export async function listerProfils(): Promise<ProfilListe[]> {
  await garde(false);
  let fichiers: string[] = [];
  try {
    fichiers = (await readdir(DOSSIER)).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  const actif = await lireFichier(ACTIF);
  const profils = await Promise.all(
    fichiers.map(async (f) => {
      const nom = f.replace(/\.json$/, "");
      const r = await lireFichier(nom);
      return {
        nom,
        base: r?.meta.base ?? "?",
        // Un profil est « actif » quand son contenu est celui d'actif.json —
        // comparer les noms aurait menti dès qu'on modifie un profil sans le
        // réactiver.
        actif: nom !== ACTIF && !!actif && JSON.stringify(r) === JSON.stringify(actif),
      };
    }),
  );
  return profils.sort((a, b) => (a.nom === ACTIF ? -1 : b.nom === ACTIF ? 1 : a.nom.localeCompare(b.nom)));
}

async function lireFichier(nom: string): Promise<ReglageReveal | null> {
  try {
    return fusionner(JSON.parse(await readFile(join(DOSSIER, `${nom}.json`), "utf8")));
  } catch {
    return null;
  }
}

export async function chargerProfil(nom: string): Promise<ReglageReveal | null> {
  await garde(false);
  const s = nomDeProfil(nom);
  if (!s) return null;
  return lireFichier(s);
}

/**
 * Écrit un profil, assaini d'abord.
 *
 * Ce qui arrive vient du navigateur : le fichier posé sur le disque est celui
 * que `fusionner` a validé, pas celui qu'on a reçu. Un profil sur le disque
 * est donc toujours lisible par le jeu.
 */
export async function enregistrerProfil(nom: string, reglage: ReglageReveal): Promise<{ nom: string }> {
  await garde(true);
  const s = nomDeProfil(nom);
  if (!s) throw new Error("Ce nom ne donne aucun fichier possible.");
  if (s === ACTIF) throw new Error("« actif » se remplace par « Rendre actif », jamais directement.");
  const propre = fusionner({ ...reglage, meta: { ...reglage.meta, nom: s } });
  await mkdir(DOSSIER, { recursive: true });
  await writeFile(join(DOSSIER, `${s}.json`), `${JSON.stringify(propre, null, 2)}\n`, "utf8");
  return { nom: s };
}

/**
 * Fait d'un profil celui que le jeu sert.
 *
 * Une copie, pas un lien : le jeu importe `actif.json` au chargement du
 * module, et un fichier commité vaut mieux qu'un pointeur qu'il faudrait
 * suivre. Le profil d'origine reste à côté, sous son nom.
 */
export async function rendreActif(nom: string): Promise<void> {
  await garde(true);
  const s = nomDeProfil(nom);
  const r = await lireFichier(s);
  if (!r) throw new Error(`Le profil « ${nom} » est introuvable.`);
  await writeFile(join(DOSSIER, `${ACTIF}.json`), `${JSON.stringify(r, null, 2)}\n`, "utf8");
}
