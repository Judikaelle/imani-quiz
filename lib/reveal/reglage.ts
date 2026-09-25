/**
 * Ce qui se règle dans le projecteur, et où ça vit.
 *
 * Les durées des temps, le timing des stickers et le catalogue des macarons
 * étaient des nombres écrits en dur dans reveal-script.ts et duel-reveal.tsx.
 * Pour en changer un, il fallait ouvrir le code, comprendre à quelle branche
 * il appartenait, relancer, retomber sur le bon scénario. À ce prix-là on ne
 * règle pas une sensation : on la suppose.
 *
 * Ils sont donc devenus de la DONNÉE. La logique ne bouge pas — quel scénario
 * raconte quelle question, dans quel ordre, reste dans reveal-script.ts. Seuls
 * les nombres et le catalogue sortent, dans un profil qu'on peut regarder,
 * comparer et remplacer.
 *
 * Un profil est un fichier de `profils-reveal/`. `actif.json` est celui que le
 * jeu sert ; les autres sont des propositions qu'on garde pour les comparer.
 * Le Banc (onglet du mode debug) les écrit, en local seulement.
 */
import type { RevealGroup } from "@/lib/duel/reveal-script";
import profilActif from "@/profils-reveal/actif.json";
import { type ChoixDEntree, entreeRelue } from "@/lib/reveal/entrees";
import { type ChoixDeRarete, estUnChoixDeRarete } from "@/lib/reveal/rarete";
import { estUnVinyle, type Vinyle } from "@/lib/reveal/vinyle";

// ---------------------------------------------------------------------------
// Les temps
// ---------------------------------------------------------------------------

/**
 * Les durées des temps du projecteur, en millisecondes.
 *
 * La forme suit celle de reveal-script.ts et non l'inverse : `question` est
 * une clé unique parce que le scénario la partage entre ses onze branches
 * (un seul `const question: RevealStep`), tandis que « le pari perdu » et
 * « tout les oppose » ont leurs propres temps parce qu'eux seuls déroulent
 * les deux joueurs séparément — chez eux l'ordre EST le récit.
 *
 * Ce qui n'apparaît pas ici n'est pas réglable, et c'est voulu : l'ordre des
 * temps et le choix du scénario sont de la logique, pas des réglages.
 */
export interface ReglageTemps {
  /** L'énoncé qui s'écrit. Partagé par tous les scénarios. */
  question: number;
  /** Une annonce qui tombe seule. */
  mise: number;
  /** Les deux annonces d'un bloc — quand c'est leur égalité qui est le message. */
  misesEnsemble: number;
  /** Une réponse qui tombe seule. */
  reponse: number;
  /** Les deux réponses d'un bloc. */
  reponsesEnsemble: number;
  /** La bonne réponse, et les capsules qui se peignent avec. */
  verdict: number;
  /** Le décompte des points, qui ferme tous les récits. */
  points: number;
  /** La course des temps, glissée avant le décompte quand les deux ont juste. */
  frise: number;
  /** La courbe des scores, qui ferme la dernière question. */
  courbe: number;
  /** La même courbe, mais surgie au milieu d'un dépassement — elle est plus brève. */
  courbeDepassement: number;
  /** Le temps muet que « Dernière question ! » occupe en tête. */
  dernierAppel: number;
}

/**
 * Les tailles, en un seul endroit.
 *
 * Elles étaient des classes Tailwind semées dans les composants — `size-24`
 * ici, `text-3xl` là. Pour savoir si un macaron gagnait à être plus gros il
 * fallait éditer, relancer, refabriquer une partie. Ce sont pourtant les
 * réglages qu'on juge le plus vite à l'œil, et qu'on veut donc pouvoir
 * pousser en regardant.
 *
 * Des multiplicateurs et des pixels plutôt que des classes : une classe
 * Tailwind ne se règle pas au curseur, et la liste des tailles possibles
 * n'est pas celle qu'on veut ici — entre `size-20` et `size-24` il manque
 * précisément ce qu'on cherche.
 */
export interface ReglageApparence {
  /** Le diamètre d'un macaron, en pixels. */
  macaronPx: number;
  /** L'échelle du texte d'un macaron, autour de sa valeur d'origine. */
  macaronTexte: number;
  /** L'échelle de l'énoncé, la plus grosse chose à l'écran. */
  enonceTexte: number;
  /** L'échelle des colonnes des deux joueurs. */
  colonnesTexte: number;
  /** L'échelle des deux scores, en tête de scène. */
  scoreTexte: number;
  /** L'arrondi des blocs, en rem — l'allure générale tient beaucoup à lui. */
  blocRayon: number;
  /** La largeur d'une feuille du cahier, en pixels — son plafond : la marge peut être plus étroite. */
  cahierLargeurPx: number;
  /** La hauteur d'une ligne du cahier, en pixels. */
  cahierLignePx: number;
  /** Le diamètre d'une gommette, en pixels. */
  cahierGommettePx: number;
  /** L'échelle du texte du cahier, autour de sa valeur d'origine. */
  cahierTexte: number;
  /**
   * Les teintes des deux joueurs et des deux verdicts.
   *
   * Ce sont des chaînes CSS et non des noms de jeton : le banc doit pouvoir
   * essayer une couleur qui n'existe pas encore dans la palette, sans quoi il
   * ne servirait qu'à choisir parmi ce qui est déjà décidé. Une valeur qui
   * n'en est pas une se replie sur le défaut plutôt que de peindre du vide.
   */
  couleurMien: string;
  couleurSien: string;
  couleurJuste: string;
  couleurRate: string;
}

/** Ce qui tient au sticker d'annonce et à la frappe de l'énoncé. */
export interface ReglageStickers {
  /** Combien de temps un sticker reste à l'écran avant de se retirer. */
  fenetreMs: number;
  /** Le silence avant que l'énoncé ne commence à s'écrire. */
  frappeDebutMs: number;
  /** Sur combien de temps l'énoncé s'écrit en entier. */
  frappeFenetreMs: number;
  /** Ignore `fenetreMs` : le sticker ne s'efface jamais tout seul. */
  dureeIllimitee: boolean;
  /**
   * Les stickers non décollés RESTENT d'une question à l'autre et
   * s'EMPILENT, au lieu que le suivant remplace le précédent. Implique de
   * fait une durée illimitée pour chaque carte empilée — un empilement qui
   * s'auto-vide au fil du temps n'accumulerait jamais rien.
   */
  empileALaQuestion: boolean;
  /**
   * La rareté des stickers : tirée au hasard en partie, comme une carte à
   * collectionner — voir lib/reveal/rarete.ts. Le Banc en force une pour la
   * régler.
   */
  rarete: ChoixDeRarete;
  /** Blanc, ou transparent là où il était blanc — voir lib/reveal/vinyle.ts. */
  vinyle: Vinyle;
}

/**
 * Où se pose chaque bloc, et quelle place il prend.
 *
 * Le projecteur est une colonne : le tableau, l'énoncé, les deux colonnes.
 * Leur donner un `x/y` absolu casserait cette mise en page — et la réécrire
 * en toile posée librement reviendrait à refaire le projecteur pour pouvoir
 * le régler, ce qui est le mauvais sens.
 *
 * Un DÉCALAGE, donc, et non une position : `translate` déplace ce qu'on voit
 * sans toucher à la place que la colonne réserve, si bien qu'un bloc se pousse
 * où l'on veut sans pousser ses voisins. L'échelle suit le même principe.
 *
 * En pourcentage de la scène et non en pixels : le projecteur est mis à
 * l'échelle de l'écran, et un décalage en pixels ne serait le bon que sur un
 * seul.
 */
export interface PlacementBloc {
  /** Décalage horizontal, en % de la largeur du bloc. Zéro = là où la colonne le pose. */
  dx: number;
  /** Décalage vertical, en % de la hauteur du bloc. */
  dy: number;
  /** Taille du bloc autour de sa taille naturelle. */
  echelle: number;
  /** Inclinaison, en degrés — même principe que la rotation d'un macaron. */
  rotation: number;
}

/** Les blocs qui se placent — les mêmes que ceux que la scène sait désigner. */
export type BlocReglable = "stickers" | "macarons" | "enonce" | "reponse" | "colonnes" | "capsule" | "tableau" | "decompte" | "frise" | "courbe" | "cahier";

export type ReglagePlacements = Record<BlocReglable, PlacementBloc>;

/**
 * Les animations du projecteur : ce qu'elles durent et comment elles courent.
 *
 * Leurs durées et leurs courbes étaient écrites dans `app/globals.css`, une
 * par règle. Même problème que les temps avant qu'ils ne sortent : pour
 * savoir si un rebond gagne à durer cent millisecondes de plus, il fallait
 * éditer la feuille de style et retomber sur le bon scénario.
 *
 * Elles sortent donc ici, et la feuille de style les lit en propriétés
 * personnalisées — avec la valeur d'aujourd'hui en repli, de sorte qu'une page
 * sans profil se comporte exactement comme avant.
 *
 * La courbe est une chaîne CSS libre : le banc doit pouvoir essayer un
 * `cubic-bezier` qui n'existe nulle part, sinon il ne sert qu'à choisir parmi
 * ce qui est déjà décidé.
 */
export interface ReglageAnimation {
  dureeMs: number;
  courbe: string;
}

/**
 * Celles qui valent d'être réglées : ce qui entre, ce qui tombe, ce qui
 * respire. Les fonds du menu — les bananes, les ballons — n'en sont pas :
 * elles ne se jugent pas au dixième et n'appartiennent pas au projecteur.
 */
export type NomDAnimation =
  | "rise"
  | "pop"
  | "drop"
  | "slam"
  | "stinger"
  | "gain"
  | "wobble"
  | "pulse"
  | "foulee";

export type ReglageAnimations = Record<NomDAnimation, ReglageAnimation>;

export const NOMS_DANIMATION: readonly NomDAnimation[] = [
  "rise", "pop", "drop", "slam", "stinger", "gain", "wobble", "pulse", "foulee",
];

export const BLOCS_REGLABLES: readonly BlocReglable[] = [
  "stickers",
  "macarons",
  "enonce",
  "reponse",
  "colonnes",
  "capsule",
  "tableau",
  "decompte",
  "frise",
  "courbe",
  "cahier",
];

// ---------------------------------------------------------------------------
// Les macarons
// ---------------------------------------------------------------------------

/**
 * Ce qu'un macaron regarde pour décider s'il se colle.
 *
 * Déclaratif — une variable, un opérateur, une valeur — et non une fonction :
 * c'est ce qui permet de l'écrire depuis le Banc, de l'enregistrer en JSON et
 * de le relire. Une condition en JavaScript aurait été plus souple et
 * n'aurait jamais quitté le code.
 */
export type VariableMacaron =
  | "serie"
  | "serieAdverse"
  | "ecartTempsMs"
  | "certitude"
  | "certitudeAdverse"
  | "ecartCertitude"
  | "juste"
  | "toutFaux"
  | "toutJuste"
  | "changementDeTete"
  | "pariPerdu"
  | "derniereQuestion";

export type OperateurMacaron = ">=" | "<=" | "==" | "vrai";

export interface DeclencheurDef {
  variable: VariableMacaron;
  operateur: OperateurMacaron;
  /** Ignorée par l'opérateur « vrai ». */
  valeur?: number;
}

/**
 * Sur quel joueur un macaron se colle.
 *
 * Le projecteur montre deux colonnes ; un macaron n'a pas toujours de sens des
 * deux côtés. « ×3 » suit la série de chacun, donc les deux ; « pari perdu »
 * ne désigne que celui qui s'est effondré.
 */
export type CibleMacaron = "mien" | "sien" | "les-deux" | "meneur" | "traine";

export interface MacaronDef {
  /** Identité stable : elle sert de clé de rendu, et son changement rejoue l'arrivée. */
  id: string;
  emoji: string;
  /** Gabarit — `{serie}`, `{serieAdverse}` et `{ecart}` y sont remplacés. */
  texte: string;
  /** Une variable CSS de la palette, `var(--candy-…)`. */
  tone: string;
  quand: DeclencheurDef;
  cible: CibleMacaron;
  apparition: {
    /** Le chapitre du reveal à partir duquel il paraît (voir activeGroup). */
    groupe: RevealGroup;
    delaiMs: number;
    /** Une classe d'animation de globals.css. */
    animation: string;
  };
  /**
   * En pourcentage du cadre, du point de vue du joueur qui regarde.
   *
   * Le côté adverse est le MIROIR de celui-ci (x devient 100 − x) : les deux
   * colonnes du projecteur sont symétriques, et deux jeux de coordonnées
   * auraient dérivé au premier réglage.
   */
  position: { x: number; y: number; rotation: number };
}

// ---------------------------------------------------------------------------
// Le profil
// ---------------------------------------------------------------------------

/**
 * Les rythmes internes d'un bloc : ce qui court À L'INTÉRIEUR une fois qu'il
 * est à l'écran.
 *
 * À distinguer des temps du scénario, qui disent COMBIEN DE TEMPS un bloc
 * reste. Le décompte dure ce que le scénario lui accorde ; la vitesse à
 * laquelle ses termes s'ajoutent est autre chose, et c'est celle-ci.
 *
 * Ces quatre nombres vivaient en dur dans trois composants. Le Banc existe
 * pour régler le rythme du reveal, et ceux-là demandaient encore d'éditer le
 * code et de relancer — le trou le plus visible dans ce qu'il promet.
 */
export interface ReglageRythmes {
  /** Entre la première addition et la seconde : le décalage qui permet de suivre les deux. */
  decompteDecalageMs: number;
  /** Le pas de l'addition, d'un terme au suivant. */
  decomptePasMs: number;
  /** La course des temps, du départ à l'arrivée du plus lent. */
  courseMs: number;
  /** Son plancher : en dessous, la course ne se voit plus courir. */
  courseMinMs: number;
  /** Le temps que le cahier laisse au décompte avant d'écrire sa ligne. */
  cahierEcritureMs: number;
}

export interface ReglageReveal {
  meta: {
    nom: string;
    /** La version du jeu au moment où le profil a été enregistré. */
    base: string;
  };
  temps: ReglageTemps;
  stickers: ReglageStickers;
  rythmes: ReglageRythmes;
  apparence: ReglageApparence;
  placements: ReglagePlacements;
  animations: ReglageAnimations;
  /**
   * L'entrée de chaque bloc, choisie au Banc dans le catalogue de
   * lib/reveal/entrees.ts — « » garde celle que le composant écrit.
   * Les macarons n'en ont pas ici : chacun choisit la sienne.
   */
  entrees: ReglageEntrees;
  macarons: MacaronDef[];
}

export type ReglageEntrees = Record<BlocReglable, ChoixDEntree>;

// ---------------------------------------------------------------------------
// Le défaut
// ---------------------------------------------------------------------------

/**
 * Le comportement d'aujourd'hui, transcrit en donnée.
 *
 * Ces nombres viennent tels quels de reveal-script.ts et de duel-reveal.tsx —
 * un test fige les frontières de temps de chaque scénario pour que la
 * transcription reste vérifiable, et non seulement crue sur parole.
 *
 * Il sert aussi de socle de fusion : un profil incomplet ou abîmé retombe
 * dessus champ par champ plutôt que de casser le projecteur.
 */
export const REGLAGE_DEFAUT: ReglageReveal = {
  meta: { nom: "défaut", base: "0.28.1" },
  temps: {
    question: 6200,
    // Les temps d'un récit qui se déroule élément par élément. Le bloc unique
    // qu'ils remplacent durait 3 400 ms pour les quatre à la fois : les
    // séparer allonge une question ordinaire d'environ quatre secondes, et
    // c'est le prix du suspense qu'on a décidé de payer.
    mise: 1200,
    misesEnsemble: 1600,
    reponse: 1200,
    reponsesEnsemble: 1600,
    verdict: 2600,
    points: 2600,
    frise: 5400,
    courbe: 4200,
    courbeDepassement: 3200,
    dernierAppel: 2400,
  },
  stickers: { fenetreMs: 5000, frappeDebutMs: 600, frappeFenetreMs: 6000, dureeIllimitee: false, empileALaQuestion: false, rarete: "aleatoire", vinyle: "blanc" },
  rythmes: { decompteDecalageMs: 900, decomptePasMs: 220, courseMs: 4200, courseMinMs: 1100, cahierEcritureMs: 260 },
  // Les valeurs d'aujourd'hui : 96 px, c'est `size-24`, et les échelles à 1
  // laissent chaque texte à la taille qu'il avait.
  apparence: {
    macaronPx: 96,
    macaronTexte: 1,
    enonceTexte: 1,
    colonnesTexte: 1,
    scoreTexte: 1,
    blocRayon: 1.35,
    cahierLargeurPx: 400,
    cahierLignePx: 34,
    cahierGommettePx: 30,
    cahierTexte: 1,
    // Les teintes que le projecteur écrivait en dur : les sortir ici ne
    // change rien à l'écran tant qu'on n'y touche pas.
    couleurMien: "var(--candy-p1)",
    couleurSien: "var(--candy-p2)",
    couleurJuste: "var(--candy-win)",
    couleurRate: "var(--candy-lose)",
  },
  // Aucun décalage, aucune mise à l'échelle : le projecteur tel qu'il se pose
  // aujourd'hui. Un profil qui n'y touche pas ne change rien.
  placements: {
    // Un tout petit angle par défaut sur les stickers : même sans toucher à
    // rien, la carte a l'air posée à la main plutôt qu'alignée au pixel.
    stickers: { dx: 0, dy: 0, echelle: 1, rotation: -4 },
    macarons: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
    reponse: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
    enonce: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
    colonnes: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
    capsule: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
    tableau: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
    decompte: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
    frise: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
    courbe: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
    cahier: { dx: 0, dy: 0, echelle: 1, rotation: 0 },
  },
  // Chaque bloc garde l'entrée que son composant écrit.
  entrees: {
    stickers: "",
    macarons: "",
    enonce: "",
    reponse: "",
    colonnes: "",
    capsule: "",
    tableau: "",
    decompte: "",
    frise: "",
    courbe: "",
    cahier: "",
  },
  // Les durées et les courbes que `app/globals.css` écrivait en dur, reprises
  // telles quelles — un test les compare à la feuille de style.
  animations: {
    rise: { dureeMs: 350, courbe: "ease-out" },
    pop: { dureeMs: 400, courbe: "ease-out" },
    drop: { dureeMs: 700, courbe: "cubic-bezier(0.34, 1.3, 0.5, 1)" },
    slam: { dureeMs: 700, courbe: "cubic-bezier(0.16, 1, 0.3, 1)" },
    stinger: { dureeMs: 2400, courbe: "cubic-bezier(0.16, 1, 0.3, 1)" },
    gain: { dureeMs: 1800, courbe: "cubic-bezier(0.16, 1, 0.3, 1)" },
    wobble: { dureeMs: 2400, courbe: "ease-in-out" },
    pulse: { dureeMs: 1400, courbe: "ease-in-out" },
    foulee: { dureeMs: 380, courbe: "ease-in-out" },
  },
  macarons: [
    {
      // Le seul qui existait avant le catalogue. Il vit tant que la série
      // tient — un autocollant se colle et reste collé.
      //
      // Chapitre 0, et ce n'est pas un oubli : il paraissait dès l'ouverture
      // de la carte, en comptant les questions DÉJÀ révélées. C'est le
      // contexte qui avance sa valeur au chapitre du décompte (voir `jusqua`
      // dans duel-reveal.tsx), pas son apparition.
      id: "serie",
      emoji: "🔥",
      texte: "×{serie}",
      tone: "var(--candy-gold)",
      quand: { variable: "serie", operateur: ">=", valeur: 2 },
      cible: "les-deux",
      apparition: { groupe: 0, delaiMs: 0, animation: "duel-pop" },
      position: { x: 5, y: 25, rotation: -6 },
    },
  ],
};

// ---------------------------------------------------------------------------
// La fusion, et le profil servi
// ---------------------------------------------------------------------------

/** Un nombre venu d'un fichier édité à la main : fini, positif, et pas absurde. */
function ms(valeur: unknown, defaut: number): number {
  return typeof valeur === "number" && Number.isFinite(valeur) && valeur >= 0 && valeur <= 60_000
    ? Math.round(valeur)
    : defaut;
}

/** Une échelle reste dans un intervalle où le texte demeure lisible. */
function echelle(valeur: unknown, defaut: number): number {
  return typeof valeur === "number" && Number.isFinite(valeur) && valeur >= 0.5 && valeur <= 2.5
    ? Math.round(valeur * 100) / 100
    : defaut;
}

/**
 * Une taille en pixels, avec SES bornes.
 *
 * Elles n'étaient nulle part : `macaronPx` portait sa condition écrite en
 * ligne, bornée à [32, 200]. La recopier pour une largeur de feuille aurait
 * rejeté 232 en silence — le profil serait retombé sur son défaut sans rien
 * dire, et on aurait cherché la panne dans le rendu.
 */
function pixels(valeur: unknown, defaut: number, min: number, max: number): number {
  return typeof valeur === "number" && Number.isFinite(valeur) && valeur >= min && valeur <= max
    ? Math.round(valeur)
    : defaut;
}

/** Un arrondi reste entre l'angle droit et la pastille. */
function rayon(valeur: unknown, defaut: number): number {
  return typeof valeur === "number" && Number.isFinite(valeur) && valeur >= 0 && valeur <= 3
    ? Math.round(valeur * 100) / 100
    : defaut;
}

/**
 * Une couleur, ou le défaut.
 *
 * On ne valide pas la syntaxe CSS — elle est trop vaste, et un profil écrit à
 * la main a le droit d'essayer `oklch()` ou un dégradé. On écarte seulement ce
 * qui n'est pas une chaîne, ce qui est vide, et ce qui contient de quoi sortir
 * d'une valeur de style : un profil est du contenu, et il finit dans un
 * attribut `style`.
 */
function couleur(valeur: unknown, defaut: string): string {
  if (typeof valeur !== "string") return defaut;
  const net = valeur.trim();
  if (net === "" || net.length > 64) return defaut;
  return /[;{}<>]/.test(net) ? defaut : net;
}

/**
 * Un décalage reste dans ce qui garde le bloc à portée de la scène.
 *
 * En pourcents de la taille du BLOC lui-même — un `translate()` CSS ne sait
 * pas faire autrement. Un petit bloc (un sticker, un macaron) devait donc se
 * pousser de plusieurs fois sa propre largeur pour aller loin sur un grand
 * écran, et la borne d'avant (200) ne le lui permettait pas — 100%, déjà le
 * maximum proposé par le Banc, ne le déplaçait que d'une largeur de carte.
 */
function decalage(valeur: unknown, defaut: number): number {
  return typeof valeur === "number" && Number.isFinite(valeur) && valeur >= -600 && valeur <= 600
    ? Math.round(valeur)
    : defaut;
}

/** Une inclinaison reste un angle, pas un tour complet. */
function angle(valeur: unknown, defaut: number): number {
  return typeof valeur === "number" && Number.isFinite(valeur) && valeur >= -180 && valeur <= 180
    ? Math.round(valeur)
    : defaut;
}

/** Un réglage qui ne vaut que oui ou non. */
function booleen(valeur: unknown, defaut: boolean): boolean {
  return typeof valeur === "boolean" ? valeur : defaut;
}

/**
 * Une courbe d'animation, ou le défaut.
 *
 * Même raisonnement que pour les couleurs : on ne valide pas la grammaire CSS,
 * on écarte seulement ce qui permettrait de sortir d'une valeur de propriété.
 * Un profil est du contenu, et celui-ci finit dans un `style`.
 */
function courbe(valeur: unknown, defaut: string): string {
  if (typeof valeur !== "string") return defaut;
  const net = valeur.trim();
  if (net === "" || net.length > 64) return defaut;
  return /[;{}<>]/.test(net) ? defaut : net;
}

/** Une animation du projecteur, champ par champ. */
function animation(brut: unknown, defaut: ReglageAnimation): ReglageAnimation {
  const a = (brut ?? {}) as Record<string, unknown>;
  return {
    // Zéro est une valeur utile — elle coupe l'animation — d'où la borne
    // basse à 0 et non à une durée minimale.
    dureeMs: typeof a.dureeMs === "number" && Number.isFinite(a.dureeMs) && a.dureeMs >= 0 && a.dureeMs <= 20_000
      ? Math.round(a.dureeMs)
      : defaut.dureeMs,
    courbe: courbe(a.courbe, defaut.courbe),
  };
}

/** Le placement d'un bloc, champ par champ. */
function placement(brut: unknown, defaut: PlacementBloc): PlacementBloc {
  const p = (brut ?? {}) as Record<string, unknown>;
  return {
    dx: decalage(p.dx, defaut.dx),
    dy: decalage(p.dy, defaut.dy),
    echelle: echelle(p.echelle, defaut.echelle),
    rotation: angle(p.rotation, defaut.rotation),
  };
}

function pourcent(valeur: unknown, defaut: number): number {
  return typeof valeur === "number" && Number.isFinite(valeur) ? Math.max(0, Math.min(100, valeur)) : defaut;
}

const VARIABLES_CONNUES = new Set<string>([
  "serie", "serieAdverse", "ecartTempsMs", "certitude", "certitudeAdverse", "ecartCertitude",
  "juste", "toutFaux", "toutJuste", "changementDeTete", "pariPerdu", "derniereQuestion",
]);
const CIBLES_CONNUES = new Set<string>(["mien", "sien", "les-deux", "meneur", "traine"]);
const OPERATEURS_CONNUS = new Set<string>([">=", "<=", "==", "vrai"]);

/**
 * Les animations de macaron sorties du jeu, et celle qui les remplace — le
 * « boing » a laissé sa place au « posé » (voir `.duel-pose`).
 */
const ANIMATIONS_REMPLACEES: Record<string, string> = { "duel-boing": "duel-pose" };

/**
 * Ne garde d'un macaron que ce qui est utilisable, ou rien.
 *
 * Un profil est un fichier qu'on édite à la main autant qu'avec le Banc. Un
 * macaron dont la variable n'existe pas ne doit pas faire tomber le
 * projecteur au milieu d'un duel : il est simplement écarté, et le reste du
 * profil tient.
 */
function assainirMacaron(brut: unknown): MacaronDef | null {
  if (!brut || typeof brut !== "object") return null;
  const m = brut as Record<string, unknown>;
  const quand = (m.quand ?? {}) as Record<string, unknown>;
  if (typeof m.id !== "string" || m.id.trim() === "") return null;
  if (typeof quand.variable !== "string" || !VARIABLES_CONNUES.has(quand.variable)) return null;
  if (typeof quand.operateur !== "string" || !OPERATEURS_CONNUS.has(quand.operateur)) return null;

  const app = (m.apparition ?? {}) as Record<string, unknown>;
  const pos = (m.position ?? {}) as Record<string, unknown>;
  const groupe = typeof app.groupe === "number" && app.groupe >= 0 && app.groupe <= 4 ? app.groupe : 2;

  return {
    id: m.id,
    emoji: typeof m.emoji === "string" && m.emoji !== "" ? m.emoji.slice(0, 4) : "✨",
    texte: typeof m.texte === "string" ? m.texte.slice(0, 24) : "",
    tone: typeof m.tone === "string" && m.tone.startsWith("var(--") ? m.tone : "var(--candy-gold)",
    quand: {
      variable: quand.variable as VariableMacaron,
      operateur: quand.operateur as OperateurMacaron,
      valeur: typeof quand.valeur === "number" && Number.isFinite(quand.valeur) ? quand.valeur : undefined,
    },
    cible: typeof m.cible === "string" && CIBLES_CONNUES.has(m.cible) ? (m.cible as CibleMacaron) : "les-deux",
    apparition: {
      groupe: groupe as RevealGroup,
      delaiMs: ms(app.delaiMs, 0),
      animation:
        typeof app.animation === "string" && /^[a-z-]+$/.test(app.animation)
          ? (ANIMATIONS_REMPLACEES[app.animation] ?? app.animation)
          : "duel-pop",
    },
    position: {
      x: pourcent(pos.x, 5),
      y: pourcent(pos.y, 30),
      rotation: typeof pos.rotation === "number" && Number.isFinite(pos.rotation) ? Math.max(-30, Math.min(30, pos.rotation)) : -6,
    },
  };
}

/**
 * Un profil complet, à partir de ce qu'un fichier propose.
 *
 * Champ par champ, avec le défaut en repli : un profil écrit à la main peut
 * ne régler que trois durées et laisser tout le reste tranquille, ce qui est
 * exactement l'usage qu'on veut en avoir.
 */
export function fusionner(brut: unknown): ReglageReveal {
  const d = REGLAGE_DEFAUT;
  if (!brut || typeof brut !== "object") return d;
  const p = brut as Record<string, unknown>;
  const t = (p.temps ?? {}) as Record<string, unknown>;
  // `cartons` est l'ancien nom du bloc : un brouillon écrit avant qu'il ne
  // devienne « stickers » se relit sans perdre ses valeurs.
  const c = (p.stickers ?? p.cartons ?? {}) as Record<string, unknown>;
  const ry = (p.rythmes ?? {}) as Record<string, unknown>;
  const a = (p.apparence ?? {}) as Record<string, unknown>;
  const pl = (p.placements ?? {}) as Record<string, unknown>;
  const an = (p.animations ?? {}) as Record<string, unknown>;
  const en = (p.entrees ?? {}) as Record<string, unknown>;
  const meta = (p.meta ?? {}) as Record<string, unknown>;

  const macarons = Array.isArray(p.macarons)
    ? p.macarons.map(assainirMacaron).filter((m): m is MacaronDef => m !== null)
    : d.macarons;

  return {
    meta: {
      nom: typeof meta.nom === "string" && meta.nom !== "" ? meta.nom : d.meta.nom,
      base: typeof meta.base === "string" ? meta.base : d.meta.base,
    },
    temps: {
      question: ms(t.question, d.temps.question),
      mise: ms(t.mise, d.temps.mise),
      misesEnsemble: ms(t.misesEnsemble, d.temps.misesEnsemble),
      reponse: ms(t.reponse, d.temps.reponse),
      reponsesEnsemble: ms(t.reponsesEnsemble, d.temps.reponsesEnsemble),
      verdict: ms(t.verdict, d.temps.verdict),
      points: ms(t.points, d.temps.points),
      frise: ms(t.frise, d.temps.frise),
      courbe: ms(t.courbe, d.temps.courbe),
      courbeDepassement: ms(t.courbeDepassement, d.temps.courbeDepassement),
      dernierAppel: ms(t.dernierAppel, d.temps.dernierAppel),
    },
    stickers: {
      fenetreMs: ms(c.fenetreMs, d.stickers.fenetreMs),
      frappeDebutMs: ms(c.frappeDebutMs, d.stickers.frappeDebutMs),
      frappeFenetreMs: ms(c.frappeFenetreMs, d.stickers.frappeFenetreMs),
      dureeIllimitee: booleen(c.dureeIllimitee, d.stickers.dureeIllimitee),
      empileALaQuestion: booleen(c.empileALaQuestion, d.stickers.empileALaQuestion),
      rarete: estUnChoixDeRarete(c.rarete) ? c.rarete : d.stickers.rarete,
      vinyle: estUnVinyle(c.vinyle) ? c.vinyle : d.stickers.vinyle,
    },
    rythmes: {
      decompteDecalageMs: ms(ry.decompteDecalageMs, d.rythmes.decompteDecalageMs),
      decomptePasMs: ms(ry.decomptePasMs, d.rythmes.decomptePasMs),
      courseMs: ms(ry.courseMs, d.rythmes.courseMs),
      courseMinMs: ms(ry.courseMinMs, d.rythmes.courseMinMs),
      cahierEcritureMs: ms(ry.cahierEcritureMs, d.rythmes.cahierEcritureMs),
    },
    apparence: {
      macaronPx: pixels(a.macaronPx, d.apparence.macaronPx, 32, 200),
      macaronTexte: echelle(a.macaronTexte, d.apparence.macaronTexte),
      enonceTexte: echelle(a.enonceTexte, d.apparence.enonceTexte),
      colonnesTexte: echelle(a.colonnesTexte, d.apparence.colonnesTexte),
      scoreTexte: echelle(a.scoreTexte, d.apparence.scoreTexte),
      blocRayon: rayon(a.blocRayon, d.apparence.blocRayon),
      cahierLargeurPx: pixels(a.cahierLargeurPx, d.apparence.cahierLargeurPx, 160, 640),
      cahierLignePx: pixels(a.cahierLignePx, d.apparence.cahierLignePx, 20, 40),
      cahierGommettePx: pixels(a.cahierGommettePx, d.apparence.cahierGommettePx, 14, 40),
      cahierTexte: echelle(a.cahierTexte, d.apparence.cahierTexte),
      couleurMien: couleur(a.couleurMien, d.apparence.couleurMien),
      couleurSien: couleur(a.couleurSien, d.apparence.couleurSien),
      couleurJuste: couleur(a.couleurJuste, d.apparence.couleurJuste),
      couleurRate: couleur(a.couleurRate, d.apparence.couleurRate),
    },
    // Construits depuis la liste et non écrits un à un : ajouter un bloc ou
    // une animation ne doit pas demander de penser à la fusion, qui est
    // justement l'endroit qu'on oublie.
    placements: Object.fromEntries(
      // Même repli pour le placement, qui portait le même ancien nom.
      BLOCS_REGLABLES.map((bloc) => [
        bloc,
        placement(bloc === "stickers" ? (pl.stickers ?? pl.carton) : pl[bloc], d.placements[bloc]),
      ]),
    ) as ReglagePlacements,
    animations: Object.fromEntries(
      NOMS_DANIMATION.map((nom) => [nom, animation(an[nom], d.animations[nom])]),
    ) as ReglageAnimations,
    // Une entrée inconnue — un profil d'avant le catalogue, ou une animation
    // retirée depuis — retombe sur celle d'origine plutôt que de laisser le
    // bloc sans animation du tout.
    entrees: Object.fromEntries(
      BLOCS_REGLABLES.map((bloc) => [bloc, entreeRelue(en[bloc]) ?? d.entrees[bloc]]),
    ) as ReglageEntrees,
    macarons: macarons.length > 0 ? macarons : d.macarons,
  };
}

/**
 * Le profil traduit en propriétés personnalisées CSS.
 *
 * Posées sur la racine du projecteur, elles descendent à toutes ses règles —
 * c'est ce qui permet à `app/globals.css` de garder ses animations là où elles
 * sont, en les laissant lire leur durée plutôt que l'écrire.
 *
 * Un seul objet pour les deux familles : l'appelant ne devrait pas avoir à
 * savoir laquelle vient d'où.
 */
export function variablesDuReveal(reglage: ReglageReveal): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const nom of NOMS_DANIMATION) {
    vars[`--duel-${nom}-duree`] = `${reglage.animations[nom].dureeMs}ms`;
    vars[`--duel-${nom}-courbe`] = reglage.animations[nom].courbe;
  }
  return vars;
}

/**
 * Le style qui place un bloc : un décalage et une échelle, rien d'autre.
 *
 * `translate` en pourcentage du bloc lui-même, donc juste quelle que soit la
 * taille de l'écran. Rendu vide quand le placement est neutre, pour ne pas
 * poser un `transform: none` qui créerait un contexte d'empilement là où il
 * n'y en avait pas.
 */
export function stylePlacement(p: PlacementBloc): { transform?: string } {
  if (p.dx === 0 && p.dy === 0 && p.echelle === 1 && p.rotation === 0) return {};
  const rotate = p.rotation === 0 ? "" : ` rotate(${p.rotation}deg)`;
  return { transform: `translate(${p.dx}%, ${p.dy}%) scale(${p.echelle})${rotate}` };
}

/**
 * Le profil que le jeu sert, résolu une fois au chargement du module.
 *
 * `profils-reveal/actif.json` est commité : ce que voient les joueurs part
 * donc avec le déploiement, comme le journal des nouveautés, et non depuis une
 * base qu'on pourrait changer sous leurs pieds au milieu d'un duel.
 */
export const REGLAGE_ACTIF: ReglageReveal = fusionner(profilActif);
