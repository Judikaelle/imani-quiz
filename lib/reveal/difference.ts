import {
  BORNES_DE_LAPPARENCE,
  BORNES_DUNE_ANIMATION,
  BORNES_DU_RYTHME,
  BORNES_DU_STICKER,
  BORNES_DU_TEMPS,
  MOT_DE_LANIMATION,
  MOT_DE_LAPPARENCE,
  MOT_DU_PLACEMENT,
  MOT_DU_RYTHME,
  MOT_DU_STICKER,
  MOT_DU_TEMPS,
} from "@/lib/reveal/lexique";
import { BLOCS_REGLABLES, NOMS_DANIMATION, type ReglageReveal } from "@/lib/reveal/reglage";
import { CHAMPS_DU_BLOC } from "@/lib/reveal/reglages-du-bloc";
import { ENTREES } from "@/lib/reveal/entrees";
import type { CleDeTemps } from "@/lib/duel/reveal-script";

/**
 * Ce qu'on a changé depuis le profil chargé.
 *
 * Une soirée de réglage, c'est quatre-vingts curseurs qu'on peut tourner et
 * une dizaine qu'on a tournés. Au bout d'une heure, la question n'est plus
 * « où est le réglage » mais « qu'est-ce que j'ai touché » — et la seule
 * réponse était de relire le diff du fichier après l'avoir enregistré,
 * c'est-à-dire après s'être engagé.
 *
 * D'où cette comparaison. Elle sert deux choses : voir son travail d'un coup
 * d'œil avant de l'enregistrer, et défaire UNE valeur sans défaire les autres —
 * ce qu'aucun « tout remettre » ne permet.
 *
 * Pure, et pour une raison : c'est ce qui autorise à la vérifier sur des
 * profils écrits à la main, réglage par réglage, plutôt qu'à l'œil sur un
 * panneau.
 */
export interface Difference {
  /** Le chemin pointé du réglage — « temps.question », « placements.enonce.dx ». */
  chemin: string;
  /** Comme on le nomme à l'écran. */
  nom: string;
  /** Le bloc auquel il appartient, quand il en a un. */
  ou: string | null;
  avant: string;
  apres: string;
}

/** Un nombre, avec son unité, tel qu'un curseur l'affiche — ou une case, dite oui ou non. */
function dire(valeur: number | string | boolean, unite: string): string {
  if (typeof valeur === "boolean") return valeur ? "oui" : "non";
  if (typeof valeur === "string") return valeur;
  return unite === "×" ? `×${valeur.toFixed(2)}` : `${valeur} ${unite}`;
}

/** Le nom du bloc qui porte ce placement. */
function nomDuBloc(bloc: string): string {
  return CHAMPS_DU_BLOC[bloc as keyof typeof CHAMPS_DU_BLOC]?.nom ?? bloc;
}

/**
 * Les réglages qui diffèrent, dans l'ordre où le Banc les présente.
 *
 * Le catalogue des macarons ne se compare pas terme à terme : un macaron
 * ajouté, supprimé ou déplacé donnerait dix lignes pour un geste. Il compte
 * pour une ligne, qui dit seulement qu'il a bougé — son panneau montre le
 * détail bien mieux qu'une liste.
 */
export function differences(reference: ReglageReveal, courant: ReglageReveal): Difference[] {
  const out: Difference[] = [];
  const ajouter = (chemin: string, nom: string, ou: string | null, avant: number | string | boolean, apres: number | string | boolean, unite: string) => {
    if (avant === apres) return;
    out.push({ chemin, nom, ou, avant: dire(avant, unite), apres: dire(apres, unite) });
  };

  // Les temps du scénario. Ils étaient à deux étages — les partagés à plat,
  // ceux du pari perdu et des extrêmes dans un groupe à eux ; un temps nomme
  // désormais ce qu'il pose, et tous les récits y puisent.
  for (const [cle, mot] of Object.entries(MOT_DU_TEMPS)) {
    const lire = (r: ReglageReveal) => r.temps[cle as keyof typeof r.temps];
    ajouter(`temps.${cle}`, mot.nom, null, lire(reference), lire(courant), BORNES_DU_TEMPS.unite);
  }

  for (const cle of Object.keys(MOT_DU_STICKER) as (keyof typeof MOT_DU_STICKER)[]) {
    ajouter(`stickers.${cle}`, MOT_DU_STICKER[cle].nom, null, reference.stickers[cle], courant.stickers[cle], BORNES_DU_STICKER.unite);
  }

  for (const cle of Object.keys(MOT_DU_RYTHME) as (keyof typeof MOT_DU_RYTHME)[]) {
    ajouter(`rythmes.${cle}`, MOT_DU_RYTHME[cle].nom, null, reference.rythmes[cle], courant.rythmes[cle], BORNES_DU_RYTHME[cle].unite);
  }

  for (const cle of Object.keys(MOT_DE_LAPPARENCE) as (keyof typeof MOT_DE_LAPPARENCE)[]) {
    const unite = cle in BORNES_DE_LAPPARENCE ? BORNES_DE_LAPPARENCE[cle as keyof typeof BORNES_DE_LAPPARENCE].unite : "";
    ajouter(`apparence.${cle}`, MOT_DE_LAPPARENCE[cle].nom, null, reference.apparence[cle], courant.apparence[cle], unite);
  }

  for (const bloc of BLOCS_REGLABLES) {
    for (const axe of ["dx", "dy", "echelle"] as const) {
      ajouter(
        `placements.${bloc}.${axe}`,
        MOT_DU_PLACEMENT[axe].nom,
        nomDuBloc(bloc),
        reference.placements[bloc][axe],
        courant.placements[bloc][axe],
        axe === "echelle" ? "×" : "%",
      );
    }
  }

  for (const bloc of BLOCS_REGLABLES) {
    const nom = (id: string) => ENTREES.find((e) => e.id === id)?.nom ?? "d'origine";
    const avant = reference.entrees[bloc];
    const apres = courant.entrees[bloc];
    if (avant !== apres) out.push({ chemin: `entrees.${bloc}`, nom: "son entrée", ou: nomDuBloc(bloc), avant: nom(avant), apres: nom(apres) });
  }

  for (const nom of NOMS_DANIMATION) {
    ajouter(`animations.${nom}.dureeMs`, "sa durée", MOT_DE_LANIMATION[nom].nom, reference.animations[nom].dureeMs, courant.animations[nom].dureeMs, BORNES_DUNE_ANIMATION.unite);
    ajouter(`animations.${nom}.courbe`, "sa courbe", MOT_DE_LANIMATION[nom].nom, reference.animations[nom].courbe, courant.animations[nom].courbe, "");
  }

  if (JSON.stringify(reference.macarons) !== JSON.stringify(courant.macarons)) {
    out.push({
      chemin: "macarons",
      nom: "le catalogue",
      ou: "les macarons",
      avant: `${reference.macarons.length}`,
      apres: `${courant.macarons.length}`,
    });
  }

  return out;
}

/** La valeur d'un chemin pointé, quelle que soit sa profondeur. */
export function lireChemin(reglage: ReglageReveal, chemin: string): number | string | boolean | undefined {
  let ici: unknown = reglage;
  for (const pas of chemin.split(".")) {
    if (ici === null || typeof ici !== "object") return undefined;
    ici = (ici as Record<string, unknown>)[pas];
  }
  return typeof ici === "number" || typeof ici === "string" || typeof ici === "boolean" ? ici : undefined;
}

/**
 * Le même réglage, avec cette valeur-là remplacée.
 *
 * Recopie chaque étage traversé plutôt que d'écrire dedans : le réglage est
 * lu par React, et le modifier sur place ne redessinerait rien.
 */
export function poserChemin(reglage: ReglageReveal, chemin: string, valeur: number | string | boolean): ReglageReveal {
  const pas = chemin.split(".");
  const copie = (objet: Record<string, unknown>, rang: number): Record<string, unknown> => {
    const cle = pas[rang];
    const dessous = objet[cle];
    return {
      ...objet,
      [cle]:
        rang === pas.length - 1
          ? valeur
          : copie(dessous as Record<string, unknown>, rang + 1),
    };
  };
  return copie(reglage as unknown as Record<string, unknown>, 0) as unknown as ReglageReveal;
}

/** Ce que ce chemin vaut dans le profil de référence, pour l'y remettre. */
export function remettre(reference: ReglageReveal, courant: ReglageReveal, chemin: string): ReglageReveal {
  const valeur = lireChemin(reference, chemin);
  return valeur === undefined ? courant : poserChemin(courant, chemin, valeur);
}

/** Le type d'un chemin de temps, pour les appelants qui en construisent. */
export type CheminDeTemps = `temps.${CleDeTemps}`;
