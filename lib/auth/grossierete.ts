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

const jeu = new DataSet<{ originalWord?: string; mot?: string }>().addAll(englishDataset);
// Les transformations d'obscenity ramènent « nn » à « n » avant de comparer (sauf b, e, g, l, o, s) : le motif aussi.
const commeLeVoitLeDetecteur = (mot: string) => mot.replace(/([^beglos])\1+/g, "$1");
for (const mot of FRANCAIS) {
  jeu.addPhrase((p) => p.setMetadata({ mot }).addPattern(parseRawPattern(commeLeVoitLeDetecteur(mot))));
}

const detecteur = new RegExpMatcher({ ...jeu.build(), ...englishRecommendedTransformers });

export function estGrossier(pseudo: string): boolean {
  const aplati = pseudo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  // « s a l o p e », « s.a.l.o.p.e » : des lettres seules qu'un séparateur écarte.
  const recolle = /^(\S[\s._-]+)+\S$/u.test(aplati) ? aplati.replace(/[\s._-]+/g, "") : aplati;
  return detecteur.hasMatch(aplati) || detecteur.hasMatch(recolle);
}
