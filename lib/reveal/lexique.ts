import type { CleDeTemps } from "@/lib/duel/reveal-script";
import type { NomDAnimation, ReglageApparence, ReglageRythmes, ReglageStickers } from "@/lib/reveal/reglage";

/**
 * Le nom de chaque réglage, écrit une fois.
 *
 * Le Banc propose les mêmes réglages par deux chemins — par famille dans ses
 * onglets, par bloc quand on clique la scène — et chacun avait écrit ses
 * libellés dans son coin. La même fenêtre s'appelait « un sticker à l'écran »
 * ici et « le sticker reste à l'écran » là ; l'arrondi était « des blocs » d'un
 * côté et « de la carte » de l'autre. À deux, sur un vocal, ça donne dix
 * minutes à chercher un réglage que l'autre vient de nommer.
 *
 * Donc un seul lexique, et les panneaux le lisent. Un réglage porte UN nom.
 *
 * Les noms sont en minuscules et sans point final : ce sont des étiquettes,
 * posées à côté d'un curseur, et non des phrases. La phrase est dans `quoi`,
 * qui dit ce que le réglage touche — et le dit d'après ce que le code fait,
 * vérifié, pas d'après ce que le nom laisse croire.
 */
export interface Mot {
  /** L'étiquette du curseur. Minuscule, sans point. */
  nom: string;
  /** Ce que ça change à l'écran, en une phrase. */
  quoi: string;
}

/** Les durées du scénario, chemin par chemin. */
export const MOT_DU_TEMPS: Record<CleDeTemps, Mot> = {
  question: { nom: "l'énoncé", quoi: "Il s'écrit pendant ce temps. Partagé par tous les scénarios." },
  revelation: { nom: "la révélation", quoi: "Annonces, réponses et verdict d'un bloc — le déroulé ordinaire." },
  points: { nom: "le décompte", quoi: "L'addition terme à terme, et le tableau qui bouge." },
  frise: { nom: "la course des temps", quoi: "Glissée avant le décompte quand les deux ont juste." },
  courbe: { nom: "la courbe", quoi: "Ferme la dernière question du duel." },
  courbeDepassement: { nom: "la courbe d'un dépassement", quoi: "Plus brève : elle surgit en cours de duel, puis se replie." },
  dernierAppel: { nom: "« Dernière question ! »", quoi: "Un temps muet en tête, le temps que le sticker passe." },

  // « Le pari perdu » déroule les deux joueurs l'un après l'autre : ses temps
  // portent les mêmes noms que le déroulé ordinaire et ne sont pas les mêmes.
  "pariPerdu.miseDuHardi": { nom: "la mise du hardi", quoi: "Sa carte reste seule à l'écran, le temps qu'on lise ce qu'il annonçait." },
  "pariPerdu.reponseDuHardi": { nom: "sa réponse", quoi: "Ce qu'il a répondu, avant qu'on sache si c'était bon." },
  "pariPerdu.verdict": { nom: "le verdict du hardi", quoi: "Le moment où sa capsule se peint." },
  "pariPerdu.lAutreJoueur": { nom: "l'autre joueur", quoi: "Le côté d'en face, dévoilé d'un bloc après l'effondrement." },
  "pariPerdu.points": { nom: "le décompte du pari perdu", quoi: "Son propre décompte : celui du déroulé ordinaire ne s'applique pas ici." },

  "extremes.premiereMise": { nom: "la première mise", quoi: "La plus basse des deux annonces, qui tombe en premier." },
  "extremes.secondeMise": { nom: "la seconde mise", quoi: "L'autre annonce, pour que l'écart se voie." },
  "extremes.reponses": { nom: "les deux réponses", quoi: "Les deux capsules, montrées ensemble." },
  "extremes.verdict": { nom: "le verdict des extrêmes", quoi: "Les deux capsules se peignent." },
  "extremes.points": { nom: "le décompte des extrêmes", quoi: "Son propre décompte, comme pour le pari perdu." },
};

/** Le rythme des stickers et de la frappe de l'énoncé. */
export const MOT_DU_STICKER: Record<keyof ReglageStickers, Mot> = {
  // Ce curseur ne décide PAS de la durée visible : l'animation du sticker
  // finit à opacité zéro, donc c'est elle qui l'efface, souvent bien avant
  // la fin de cette fenêtre. Le nom promettait l'inverse, et on le tournait
  // sans rien voir bouger.
  fenetreMs: { nom: "la place gardée au sticker", quoi: "Le temps que le scénario lui réserve. Sa durée visible, elle, vient de son animation." },
  frappeDebutMs: { nom: "avant la frappe", quoi: "Le silence avant que l'énoncé ne commence à s'écrire." },
  frappeFenetreMs: { nom: "durée de la frappe", quoi: "Sur combien de temps l'énoncé s'écrit en entier." },
};

/** Les rythmes internes : ce qui court à l'intérieur d'un bloc déjà posé. */
export const MOT_DU_RYTHME: Record<keyof ReglageRythmes, Mot> = {
  decompteDecalageMs: { nom: "le décalage entre les deux", quoi: "Le temps que la seconde addition laisse à la première, pour qu'on suive les deux." },
  decomptePasMs: { nom: "le pas de l'addition", quoi: "D'un terme au suivant. Court, ça claque ; long, ça se lit." },
  courseMs: { nom: "la durée de la course", quoi: "Du départ à l'arrivée du plus lent des deux coureurs." },
  courseMinMs: { nom: "le plancher de la course", quoi: "En dessous, on ne voit plus courir : on voit arriver." },
};

export const BORNES_DU_RYTHME: Record<keyof ReglageRythmes, Bornes> = {
  decompteDecalageMs: { min: 0, max: 3000, pas: 50, unite: "ms" },
  decomptePasMs: { min: 0, max: 1000, pas: 10, unite: "ms" },
  courseMs: { min: 500, max: 12_000, pas: 100, unite: "ms" },
  courseMinMs: { min: 0, max: 5000, pas: 50, unite: "ms" },
};

/** Les tailles et les teintes, avec ce qu'elles touchent. */
export const MOT_DE_LAPPARENCE: Record<keyof ReglageApparence, Mot> = {
  macaronPx: { nom: "taille d'un macaron", quoi: "Son diamètre. 96 px est la valeur d'origine." },
  macaronTexte: { nom: "texte d'un macaron", quoi: "L'emoji et son mot, autour de leur taille d'origine." },
  enonceTexte: { nom: "texte de l'énoncé", quoi: "La plus grosse chose à l'écran pendant la lecture." },
  colonnesTexte: { nom: "texte des colonnes", quoi: "Les noms, les annonces et les réponses, des deux côtés." },
  scoreTexte: { nom: "texte des scores", quoi: "Les deux nombres en tête de scène." },
  blocRayon: { nom: "arrondi des cartes", quoi: "Toutes les cartes du projecteur. 1.35 rem est l'origine." },
  couleurMien: { nom: "ta couleur", quoi: "Ta colonne, ton nom, ton score." },
  couleurSien: { nom: "celle de l'adversaire", quoi: "La colonne d'en face." },
  couleurJuste: { nom: "une bonne réponse", quoi: "La capsule quand c'est juste." },
  couleurRate: { nom: "une réponse ratée", quoi: "La capsule quand c'est manqué." },
};

/**
 * Les bornes d'un réglage de taille, écrites une fois elles aussi.
 *
 * Deux panneaux proposaient le même curseur avec ses propres bornes : rien ne
 * les tenait d'accord, et un curseur qui va jusqu'à 2 ici et 1.8 là est un
 * curseur dont on ne sait plus ce qu'il permet.
 */
export interface Bornes {
  min: number;
  max: number;
  pas: number;
  /** « × » affiche un multiplicateur à deux décimales ; tout le reste suit le nombre. */
  unite: string;
}

/**
 * Les bornes d'une durée. Neuf secondes pour un temps du scénario, dix pour un
 * sticker : au-delà on ne règle plus un rythme, on fait une pause.
 */
export const BORNES_DU_TEMPS: Bornes = { min: 0, max: 9000, pas: 100, unite: "ms" };
export const BORNES_DU_STICKER: Bornes = { min: 0, max: 10_000, pas: 100, unite: "ms" };
export const BORNES_DUNE_ANIMATION: Bornes = { min: 0, max: 4000, pas: 20, unite: "ms" };

type CleDeTaille = { [K in keyof ReglageApparence]: ReglageApparence[K] extends number ? K : never }[keyof ReglageApparence];

export const BORNES_DE_LAPPARENCE: Record<CleDeTaille, Bornes> = {
  macaronPx: { min: 40, max: 180, pas: 2, unite: "px" },
  macaronTexte: { min: 0.6, max: 2, pas: 0.05, unite: "×" },
  enonceTexte: { min: 0.7, max: 2.2, pas: 0.05, unite: "×" },
  colonnesTexte: { min: 0.7, max: 1.8, pas: 0.05, unite: "×" },
  scoreTexte: { min: 0.7, max: 2, pas: 0.05, unite: "×" },
  blocRayon: { min: 0, max: 3, pas: 0.05, unite: "rem" },
};

/**
 * Les animations, dites par ce qu'elles font VRAIMENT.
 *
 * Trois descriptions mentaient avant d'être relues dans les sources : « le
 * claquement » annonçait un verdict au milieu des colonnes alors qu'il n'entre
 * jamais dans le projecteur, « le balancement » ne nommait pas les macarons
 * qui sont les seuls à l'employer. Une description fausse coûte plus cher que
 * pas de description : on tourne le curseur en cherchant l'effet ailleurs.
 */
export const MOT_DE_LANIMATION: Record<NomDAnimation, Mot> = {
  rise: { nom: "l'entrée par le bas", quoi: "Ce qui paraît en montant : l'illustration, l'explication, les gains, les lignes de la frise." },
  pop: { nom: "le surgissement", quoi: "L'emoji d'une mise, le temps sous un coureur, et l'arrivée des macarons qui la choisissent." },
  drop: { nom: "la chute", quoi: "La courbe et les médailles de la course, qui tombent en place avec un rebond." },
  slam: { nom: "le claquement", quoi: "Le nombre de questions sur l'écran d'ouverture — il n'entre pas dans le projecteur lui-même, mais un macaron peut le choisir." },
  stinger: { nom: "l'arrivée du sticker", quoi: "Toute sa vie, en fait : il paraît, tient, puis s'efface. C'est donc elle qui dit combien de temps on le voit." },
  gain: { nom: "les points gagnés", quoi: "Le nombre qui s'échappe vers le score au décompte." },
  wobble: { nom: "le balancement", quoi: "Le va-et-vient lent des macarons, qui ne s'arrête pas." },
  pulse: { nom: "la pulsation", quoi: "Le battement du point d'interrogation, tant que la réponse n'est pas dite." },
  foulee: { nom: "la foulée", quoi: "Le pas rapide des coureurs, sur la course des temps." },
};

/** Les trois réglages que porte tout bloc de la scène. */
export const MOT_DU_PLACEMENT = {
  dx: { nom: "décalage horizontal", quoi: "En pourcents de la largeur du bloc, vers la droite." },
  dy: { nom: "décalage vertical", quoi: "En pourcents de sa hauteur, vers le bas." },
  echelle: { nom: "échelle", quoi: "Sa taille, sans toucher à la place qu'il réserve autour de lui." },
} satisfies Record<"dx" | "dy" | "echelle", Mot>;

/**
 * Le nom des cinq chapitres du reveal, dans l'ordre de `RevealGroup`.
 *
 * La piste les colore, le panneau des macarons les propose comme moment
 * d'apparition : deux listes identiques, écrites chacune dans son fichier,
 * dont l'une aurait fini par ne plus dire la même chose que l'autre.
 */
export const NOM_DU_CHAPITRE = ["question", "confiance", "réponse", "tableau", "graphe"] as const;

/** Le nom court d'un temps, pour une liste où le scénario est déjà connu. */
export function nomDuTemps(cle: CleDeTemps): string {
  return MOT_DU_TEMPS[cle].nom;
}
