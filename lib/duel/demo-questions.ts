import type { SessionQuestion } from "@/lib/quiz/queries";

/** Préfixe des identifiants du pool local — voir isDemoQuestionId. */
const DEMO_QUESTION_PREFIX = "demo-";

// Pool de questions pour les comptes de démo (voir lib/auth/demo.ts) —
// culture générale, écrites à la main, entièrement indépendantes de la
// base Turso partagée avec Hyphe. Une trentaine de questions couvre
// largement une partie rapide (jusqu'à 20) ou une manche de Best of X (5),
// avec ou sans répétitions acceptables sur un usage aussi ponctuel.

function q(
  id: string,
  question: string,
  choices: string[],
  answer: string,
  explanation?: string,
  /** L'astuce de rétention, montrée au journal des erreurs — voir quiz_question.mnemonic. */
  mnemonic?: string,
): SessionQuestion {
  return {
    id,
    mode: "qcm",
    question,
    choices,
    answer,
    acceptedAnswers: null,
    explanation: explanation ?? null,
    image: null,
    mnemonic: mnemonic ?? null,
    choiceNotes: null,
    documentId: "demo",
    documentTitle: "Questions de démonstration",
    documentSlug: "demo",
  };
}

export const DEMO_QUESTIONS: SessionQuestion[] = [
  q("demo-1", "Quelle est la capitale de l'Australie ?", ["Sydney", "Melbourne", "Canberra", "Perth"], "Canberra", "Sydney et Melbourne se disputaient le titre : on a bâti une ville neuve entre les deux, fondée en 1913.", "La capitale, c'est le compromis, jamais la ville la plus connue."),
  q("demo-2", "Combien de côtés a un hexagone ?", ["5", "6", "7", "8"], "6", "La France est surnommée l'Hexagone pour ses six côtés : trois bordés par la mer, trois par la terre.", "HEXA veut dire six, comme les six pattes d'un hexapode."),
  q("demo-3", "Qui a peint La Joconde ?", ["Michel-Ange", "Léonard de Vinci", "Raphaël", "Botticelli"], "Léonard de Vinci"),
  q("demo-4", "Quel est le plus grand océan du monde ?", ["Atlantique", "Indien", "Arctique", "Pacifique"], "Pacifique", undefined, "Toutes les terres du monde tiendraient dans le Pacifique, avec de la place en trop."),
  q("demo-5", "En quelle année a eu lieu la Révolution française ?", ["1769", "1789", "1799", "1804"], "1789", "Le 14 juillet 1789, la prise de la Bastille lance la Révolution française.", "1789 : les trois derniers chiffres se suivent, 7-8-9. Aucune autre date de la liste ne monte comme ça."),
  q("demo-6", "Quel est le symbole chimique de l'or ?", ["Ag", "Au", "Fe", "Or"], "Au", "Les symboles chimiques gardent souvent le latin : Au pour aurum, l'or, comme Ag pour argentum, l'argent.", "AUrore : l'or a la couleur du soleil qui se lève."),
  q("demo-7", "Combien de joueurs compte une équipe de football sur le terrain ?", ["9", "10", "11", "12"], "11", undefined, "Un gardien, puis 4, 4 et 2 : la formation classique fait 11."),
  q("demo-8", "Quel écrivain a écrit \"Les Misérables\" ?", ["Émile Zola", "Victor Hugo", "Gustave Flaubert", "Honoré de Balzac"], "Victor Hugo"),
  q("demo-9", "Quelle planète est surnommée la \"planète rouge\" ?", ["Vénus", "Jupiter", "Mars", "Saturne"], "Mars", undefined, "Mars est rouge comme le fer rouillé de son sol, et comme le dieu de la guerre qui lui donne son nom."),
  q("demo-10", "Combien de continents compte-t-on habituellement ?", ["4", "5", "6", "7"], "7", undefined, "Sept continents, sept jours de la semaine, sept couleurs de l'arc-en-ciel."),
  q("demo-11", "Quel est le plus long fleuve du monde ?", ["Amazone", "Nil", "Yangtsé", "Mississippi"], "Nil", "L'Amazone et le Nil se disputent le titre selon la méthode de mesure — le Nil reste la réponse la plus communément admise."),
  q("demo-12", "Qui a composé \"La Flûte enchantée\" ?", ["Beethoven", "Bach", "Mozart", "Haydn"], "Mozart"),
  q("demo-13", "Quel pays a la forme d'une botte ?", ["Espagne", "Grèce", "Italie", "Portugal"], "Italie", undefined, "La botte shoote dans le ballon sicilien."),
  q("demo-14", "Combien de dents a un adulte humain, en général ?", ["28", "30", "32", "34"], "32", "Un adulte a 32 dents, dents de sagesse comprises.", "32, c'est 4 × 8 : huit dents par quart de mâchoire."),
  q("demo-15", "Quel est le plus petit pays du monde ?", ["Monaco", "Vatican", "Saint-Marin", "Liechtenstein"], "Vatican", undefined, "Le plus petit pays tient à l'intérieur d'une ville : le Vatican est dans Rome."),
  q("demo-16", "Qui a formulé la théorie de la relativité générale ?", ["Isaac Newton", "Niels Bohr", "Albert Einstein", "Max Planck"], "Albert Einstein"),
  q("demo-17", "Quelle est la monnaie officielle du Japon ?", ["Yuan", "Won", "Yen", "Ringgit"], "Yen", "Yen, yuan et won viennent du même caractère chinois, 圓, qui veut dire « rond ».", "Trois pièces rondes, un seul mot : yen, yuan et won veulent tous dire « rond »."),
  q("demo-18", "Combien d'os compte le corps humain adulte ?", ["186", "206", "226", "246"], "206", "Un bébé naît avec près de 300 os, qui se soudent en grandissant jusqu'à 206.", "Plus de la moitié de nos os sont dans les mains et les pieds : 106 sur 206."),
  q("demo-19", "Quel roi français est surnommé le \"Roi-Soleil\" ?", ["Louis XIV", "Louis XV", "Louis XVI", "François Ier"], "Louis XIV", undefined, "Louis XIV a régné soixante-douze ans, le plus long règne de France — un soleil qui ne se couche pas."),
  q("demo-20", "Quelle est la plus haute montagne du monde ?", ["K2", "Kangchenjunga", "Everest", "Makalu"], "Everest"),
  q("demo-21", "Quel gaz les plantes absorbent-elles principalement lors de la photosynthèse ?", ["Oxygène", "Azote", "Dioxyde de carbone", "Hydrogène"], "Dioxyde de carbone", undefined, "Les plantes absorbent ce que nous expirons et rendent ce que nous respirons."),
  q("demo-22", "Dans quelle ville se trouve le Colisée ?", ["Athènes", "Rome", "Naples", "Venise"], "Rome"),
  q("demo-23", "Quel est le nom du chien dans \"Tintin\" ?", ["Idéfix", "Rantanplan", "Milou", "Pif"], "Milou"),
  q("demo-24", "Combien de temps dure une révolution complète de la Terre autour du Soleil ?", ["24 heures", "1 mois", "1 an", "10 ans"], "1 an"),
  q("demo-25", "Quel instrument mesure la pression atmosphérique ?", ["Thermomètre", "Baromètre", "Hygromètre", "Anémomètre"], "Baromètre", "Au niveau de la mer, le poids de l'air suffit à faire monter le mercure de 76 cm dans un tube.", "BARO-, du grec baros, « le poids » : le baromètre pèse l'air."),
  q("demo-26", "Quelle est la langue la plus parlée au monde en nombre de locuteurs natifs ?", ["Anglais", "Espagnol", "Mandarin", "Hindi"], "Mandarin"),
  q("demo-27", "Qui a peint \"La Nuit étoilée\" ?", ["Claude Monet", "Vincent van Gogh", "Paul Cézanne", "Edgar Degas"], "Vincent van Gogh"),
  q("demo-28", "Quel est le plus grand désert chaud du monde ?", ["Kalahari", "Gobi", "Sahara", "Atacama"], "Sahara", undefined, "Le piège est le mot « chaud » : sans lui, la bonne réponse serait l'Antarctique."),
  q("demo-29", "Combien de temps faut-il à la lumière du Soleil pour atteindre la Terre, environ ?", ["8 secondes", "8 minutes", "8 heures", "8 jours"], "8 minutes"),
  q("demo-30", "Quel pays a inventé le jeu d'échecs, selon l'origine la plus communément admise ?", ["Chine", "Perse", "Inde", "Égypte"], "Inde", undefined, "La légende indienne de Sissa : un grain sur la première case, deux sur la deuxième, et le royaume n'y suffit plus."),
];

/** Fisher-Yates, duplicated rather than imported from lib/quiz/queries.ts — same reason as elsewhere in this codebase: that module pulls in the db layer, which has no business in a client bundle. */
function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Les questions de démonstration n'existent que dans ce fichier : aucune
 * ligne quiz_question ne leur correspond. Tout ce qui écrit vers les tables
 * de Hyphe doit donc les écarter — quiz_attempt.question_id porte une clé
 * étrangère vers quiz_question, que le client libsql fait respecter.
 */
export function isDemoQuestionId(id: string): boolean {
  return id.startsWith(DEMO_QUESTION_PREFIX);
}

export function pickDemoQuestionIds(count: number): string[] {
  return shuffle(DEMO_QUESTIONS)
    .slice(0, count)
    .map((question) => question.id);
}
