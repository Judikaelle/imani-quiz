import type { CleDeTemps } from "@/lib/duel/reveal-script";
import type { NomDAnimation, ReglageApparence, ReglageRythmes, ReglageStickers } from "@/lib/reveal/reglage";
import { type BlocDeScene, blocVise } from "@/lib/reveal/vise";

/**
 * Les temps de sticker et de frappe, à l'exclusion des deux cases à cocher.
 *
 * `ReglageStickers` porte désormais aussi `dureeIllimitee` et
 * `empileALaQuestion` : deux booléens, réglés par leur propre case dans le
 * panneau plutôt que par un curseur. Cette clé garde `stickers` typé sur ce
 * qu'un curseur sait vraiment afficher.
 */
type CleDeTempsDeSticker = { [K in keyof ReglageStickers]: ReglageStickers[K] extends number ? K : never }[keyof ReglageStickers];

/**
 * Tout ce qui touche un bloc de la scène, rassemblé.
 *
 * Le Banc range ses réglages par FAMILLE — les temps ensemble, les tailles
 * ensemble, les couleurs ensemble — ce qui est la bonne façon de les écrire et
 * la mauvaise façon de les trouver. Quand l'énoncé traîne, on ne se demande
 * pas « est-ce un temps ou une taille ? » : on regarde l'énoncé, et on veut
 * tout ce qui le concerne sous la main.
 *
 * D'où cette correspondance, qui est l'aboutissement de {@link blocVise} : on
 * pouvait déjà désigner un réglage depuis un bloc, un seul à la fois. Ici on
 * les veut tous.
 *
 * Déclaratif et pur, à part du rendu : c'est une correspondance qu'on veut
 * pouvoir vérifier, et qu'un test tient à jour quand un réglage s'ajoute.
 */
export interface ChampsDuBloc {
  /** Comme on le nomme à l'écran. */
  nom: string;
  /** Ce que le bloc est, en une phrase — le panneau l'affiche en tête. */
  quoi: string;
  /** Les échelles et diamètres qui le dimensionnent. */
  tailles: readonly (keyof ReglageApparence)[];
  /** Les teintes qu'il emploie. */
  couleurs: readonly (keyof ReglageApparence)[];
  /** Les temps de sticker et de frappe qui le concernent. */
  stickers: readonly CleDeTempsDeSticker[];
  /** Les rythmes qui courent à l'intérieur de lui. */
  rythmes: readonly (keyof ReglageRythmes)[];
  /** Les animations par lesquelles il entre ou respire. */
  animations: readonly NomDAnimation[];
  /**
   * Où ce bloc est rendu.
   *
   * Sert au test qui vérifie que les animations listées sont bien celles que
   * le bloc emploie. Trois erreurs s'étaient glissées ici avant qu'il
   * n'existe — « la foulée » rangée sous le tableau alors qu'elle appartient
   * à la course des temps, entre autres — et rien ne les disait : le curseur
   * s'affichait, se tournait, et ne bougeait rien.
   */
  sources: readonly string[];
}

/**
 * Le placement n'est pas listé : les quatre blocs en ont un, toujours, et le
 * panneau le pose d'office. L'énumérer serait le répéter quatre fois pour rien.
 */
export const CHAMPS_DU_BLOC: Record<BlocDeScene, ChampsDuBloc> = {
  stickers: {
    nom: "les stickers",
    quoi: "« Dernière question ! » et les annonces qui ouvrent une carte.",
    tailles: [],
    couleurs: [],
    stickers: ["fenetreMs"],
    rythmes: [],
    animations: ["stinger"],
    sources: ["components/quiz/reveal/stinger.tsx"],
  },
  macarons: {
    nom: "les macarons",
    quoi: "Les autocollants des marges : la série, le podium, les coups d'éclat.",
    // Leur diamètre et leur corps de texte. Le catalogue — qui se colle quand,
    // de quel côté, avec quel emoji — a son propre onglet : un macaron s'y
    // règle un par un, ici c'est ce qu'ils ont tous en commun.
    tailles: ["macaronPx", "macaronTexte"],
    couleurs: [],
    stickers: [],
    rythmes: [],
    animations: ["wobble"],
    sources: ["components/quiz/reveal/macarons.tsx"],
  },
  enonce: {
    nom: "l'énoncé",
    quoi: "La question qui s'écrit, et son illustration.",
    // `blocRayon` arrondit la carte de l'énoncé — c'est là qu'il se voit.
    tailles: ["enonceTexte", "blocRayon"],
    couleurs: [],
    stickers: ["frappeDebutMs", "frappeFenetreMs"],
    rythmes: [],
    animations: ["rise"],
    sources: ["components/quiz/duel-reveal.tsx"],
  },
  reponse: {
    nom: "la bonne réponse",
    quoi: "La carte du milieu : ce qu'il fallait répondre, et l'explication sous elle.",
    // `blocRayon` arrondit les cartes du projecteur, celle-ci comprise.
    tailles: ["blocRayon"],
    couleurs: [],
    stickers: [],
    rythmes: [],
    // La pulsation est le point d'interrogation qui attend la révélation ;
    // l'entrée par le bas, l'explication qui arrive sous la réponse.
    animations: ["pulse", "rise"],
    sources: ["components/quiz/duel-reveal.tsx"],
  },
  colonnes: {
    nom: "les colonnes",
    quoi: "Les deux côtés : le nom, la mise, et le temps mis pour répondre.",
    tailles: ["colonnesTexte"],
    // Les teintes du verdict sont à la capsule, qui est ce qu'elles peignent.
    couleurs: ["couleurMien", "couleurSien"],
    stickers: [],
    rythmes: [],
    animations: ["pop", "rise"],
    sources: ["components/quiz/reveal/player-column.tsx"],
  },
  capsule: {
    nom: "les capsules des réponses",
    quoi: "La réponse donnée, dans sa pastille — grise d'abord, peinte au verdict.",
    tailles: [],
    couleurs: ["couleurJuste", "couleurRate"],
    stickers: [],
    rythmes: [],
    animations: [],
    sources: ["components/quiz/reveal/player-column.tsx"],
  },
  tableau: {
    nom: "le tableau des scores",
    quoi: "Les deux scores, en tête de scène.",
    tailles: ["scoreTexte"],
    couleurs: [],
    stickers: [],
    rythmes: [],
    animations: ["gain"],
    sources: ["components/quiz/reveal/score-board.tsx"],
  },
  decompte: {
    nom: "le décompte des points",
    quoi: "L'addition des deux côtés, terme à terme, sous les colonnes.",
    tailles: [],
    // Les deux teintes de joueur : ce sont elles qui peignent les pastilles et
    // les termes qui s'ajoutent.
    couleurs: ["couleurMien", "couleurSien"],
    stickers: [],
    rythmes: ["decompteDecalageMs", "decomptePasMs"],
    // Il arrive avec l'animation choisie dans Options (lib/arrivee.ts) :
    // plus de réglage de chute ici, il ne bougerait rien.
    animations: [],
    sources: ["components/quiz/reveal/decompte.tsx"],
  },
  frise: {
    nom: "la course des temps",
    quoi: "Les deux coureurs, glissés avant le décompte quand les deux ont juste.",
    tailles: [],
    couleurs: ["couleurMien", "couleurSien"],
    stickers: [],
    rythmes: ["courseMs", "courseMinMs"],
    // Son arrivée suit l'animation choisie dans Options (lib/arrivee.ts).
    animations: ["foulee", "pop"],
    sources: ["components/quiz/reveal/time-duel.tsx"],
  },
  courbe: {
    nom: "le graph",
    quoi: "Le graphique des scores, qui ferme la dernière question — ou surgit sur un dépassement.",
    tailles: [],
    couleurs: ["couleurMien", "couleurSien"],
    stickers: [],
    rythmes: [],
    // Il arrive avec l'animation choisie dans Options (lib/arrivee.ts) :
    // plus de réglage de chute ici, il ne bougerait rien.
    animations: [],
    // Deux fichiers : le graphique se dessine dans le sien, mais c'est le
    // projecteur qui lui pose sa classe d'entrée.
    sources: ["components/quiz/duel-chart.tsx", "components/quiz/duel-reveal.tsx"],
  },
  cahier: {
    nom: "le cahier",
    quoi: "La feuille de chaque joueur, dans la marge : une ligne par question, sa mise, son verdict, et les gommettes qui s'y empilent.",
    tailles: ["cahierLargeurPx", "cahierLignePx", "cahierGommettePx", "cahierTexte"],
    couleurs: ["couleurMien", "couleurSien", "couleurJuste", "couleurRate"],
    stickers: [],
    rythmes: ["cahierEcritureMs"],
    // Aucune classe `duel-*` : la feuille ne s'anime pas. Elle écrit après la
    // question, et son lavis passe par une transition, pas une animation —
    // annoncer une animation ici ferait échouer le test qui relit la source.
    animations: [],
    sources: ["components/quiz/reveal/cahier.tsx"],
  },
};

/**
 * Les temps que CE scénario emploie et qui touchent ce bloc.
 *
 * Tirés du scénario affiché plutôt que d'une liste écrite à la main : « le
 * pari perdu » a son propre décompte, et montrer le décompte ordinaire pendant
 * qu'on le regarde ferait tourner un curseur sans que rien ne bouge — ce qui
 * est la pire chose qu'un banc puisse faire.
 */
export function tempsDuBloc(bloc: BlocDeScene, clesDuScenario: readonly CleDeTemps[]): CleDeTemps[] {
  const vus = new Set<CleDeTemps>();
  for (const cle of clesDuScenario) {
    if (blocVise({ quoi: "temps", cle }) === bloc) vus.add(cle);
  }
  return [...vus];
}
