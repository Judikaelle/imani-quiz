import {
  DataSet,
  englishDataset,
  englishRecommendedTransformers,
  parseRawPattern,
  RegExpMatcher,
} from "obscenity";

/**
 * Les pseudos injurieux, refusés au moment où on les choisit — ils
 * s'affichent dans les salons et les classements (décision de Pierre,
 * 11 décembre 2026, pour l'ouverture au public).
 *
 * La liste anglaise est celle d'`obscenity`, qui résiste au leetspeak et aux
 * lettres doublées ; la française est ici, sans accents (le pseudo est aplati
 * avant). `|` borne un mot : « con » seul est refusé, « Conan » passe.
 *
 * shortcut: une liste n'attrape pas tout — un pseudo qui passe à travers se
 * renomme à la main ; une modération dans Debug viendra si ça arrive.
 */
const FRANCAIS = [
  "connard", "connasse", "conasse", "|con|", "|cons|", "salope", "salaud", "|pute|", "|putes|", "putain",
  "encule", "|nique", "niquer", "|ntm|", "|fdp|", "|tg|", "batard", "enfoire", "petasse",
  "poufiasse", "catin", "branleur", "branleuse", "|bite|", "|bites|", "couille",
  "chatte", "|merde", "|pd|", "|pede", "tapette", "gouine", "travelo", "bougnoul", "negro",
  "negre", "youpin", "bicot", "|nazi", "hitler", "pedophile", "violeur", "|viol|",
];

// Les transformations d'obscenity ramènent « nn » à « n » avant de comparer (sauf b, e, g, l, o, s) : le motif aussi.
const commeLeVoitLeDetecteur = (mot: string) => mot.replace(/([^beglos])\1+/g, "$1");

function detecteurDe(mots: readonly string[]) {
  const jeu = new DataSet<{ originalWord?: string; mot?: string }>().addAll(englishDataset);
  for (const mot of mots) {
    jeu.addPhrase((p) => p.setMetadata({ mot }).addPattern(parseRawPattern(commeLeVoitLeDetecteur(mot))));
  }
  return new RegExpMatcher({ ...jeu.build(), ...englishRecommendedTransformers });
}

const detecteur = detecteurDe(FRANCAIS);
/** Les mêmes mots sans leurs bornes — « Conan » y tombe. Construit au premier usage : la connexion n'en a pas besoin. */
let detecteurAmple: RegExpMatcher | null = null;

const aplatir = (pseudo: string) => pseudo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function estGrossier(pseudo: string): boolean {
  const aplati = aplatir(pseudo);
  // « s a l o p e », « s.a.l.o.p.e » : des lettres seules qu'un séparateur écarte.
  const recolle = /^(\S[\s._-]+)+\S$/u.test(aplati) ? aplati.replace(/[\s._-]+/g, "") : aplati;
  return detecteur.hasMatch(aplati) || detecteur.hasMatch(recolle);
}

/**
 * Un pseudo à relire dans Debug : refusé aujourd'hui (il a pu naître avant le
 * filtre), ou qui contient un mot de la liste sans ses bornes. Beaucoup de
 * fausses alertes — « Constance » — et c'est voulu : ça signale, ça ne refuse
 * jamais.
 */
export function estDouteux(pseudo: string): boolean {
  detecteurAmple ??= detecteurDe(FRANCAIS.map((mot) => mot.replaceAll("|", "")));
  return estGrossier(pseudo) || detecteurAmple.hasMatch(aplatir(pseudo));
}
