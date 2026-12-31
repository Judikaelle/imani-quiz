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

/**
 * Le même pool, en anglais : une partie de démonstration se joue dans la
 * langue de qui l'ouvre, comme les autres. Mêmes identifiants, mêmes
 * propositions dans le même ordre ; les accroches qui ne tenaient qu'en
 * français sont réécrites.
 */
type Traduite = Pick<SessionQuestion, "question" | "choices" | "answer"> & { explanation?: string; mnemonic?: string };

const EN: Record<string, Traduite> = {
  "demo-1": { question: "What is the capital of Australia?", choices: ["Sydney", "Melbourne", "Canberra", "Perth"], answer: "Canberra", explanation: "Sydney and Melbourne both wanted the title, so a new city was built between them, founded in 1913.", mnemonic: "The capital is the compromise, never the best-known city." },
  "demo-2": { question: "How many sides does a hexagon have?", choices: ["5", "6", "7", "8"], answer: "6", explanation: "France is nicknamed \"the Hexagon\" for its six sides: three along the sea, three along land.", mnemonic: "HEXA means six, like the six legs of a hexapod." },
  "demo-3": { question: "Who painted the Mona Lisa?", choices: ["Michelangelo", "Leonardo da Vinci", "Raphael", "Botticelli"], answer: "Leonardo da Vinci" },
  "demo-4": { question: "What is the largest ocean in the world?", choices: ["Atlantic", "Indian", "Arctic", "Pacific"], answer: "Pacific", mnemonic: "All the land on Earth would fit inside the Pacific, with room to spare." },
  "demo-5": { question: "In what year did the French Revolution begin?", choices: ["1769", "1789", "1799", "1804"], answer: "1789", explanation: "On 14 July 1789, the storming of the Bastille set off the French Revolution.", mnemonic: "1789: the last three digits climb, 7-8-9. No other date in the list does." },
  "demo-6": { question: "What is the chemical symbol for gold?", choices: ["Ag", "Au", "Fe", "Or"], answer: "Au", explanation: "Chemical symbols often keep the Latin: Au for aurum, gold, as Ag for argentum, silver.", mnemonic: "AU for AUrum: gold glows like the AUrora at sunrise." },
  "demo-7": { question: "How many players does a football (soccer) team have on the pitch?", choices: ["9", "10", "11", "12"], answer: "11", mnemonic: "A goalkeeper, then 4, 4 and 2: the classic formation makes 11." },
  "demo-8": { question: "Which writer wrote \"Les Misérables\"?", choices: ["Émile Zola", "Victor Hugo", "Gustave Flaubert", "Honoré de Balzac"], answer: "Victor Hugo" },
  "demo-9": { question: "Which planet is nicknamed the \"Red Planet\"?", choices: ["Venus", "Jupiter", "Mars", "Saturn"], answer: "Mars", mnemonic: "Mars is red like the rusty iron of its soil, and like the god of war it is named after." },
  "demo-10": { question: "How many continents are usually counted?", choices: ["4", "5", "6", "7"], answer: "7", mnemonic: "Seven continents, seven days of the week, seven colours of the rainbow." },
  "demo-11": { question: "What is the longest river in the world?", choices: ["Amazon", "Nile", "Yangtze", "Mississippi"], answer: "Nile", explanation: "The Amazon and the Nile compete for the title depending on how they are measured; the Nile remains the most widely accepted answer." },
  "demo-12": { question: "Who composed \"The Magic Flute\"?", choices: ["Beethoven", "Bach", "Mozart", "Haydn"], answer: "Mozart" },
  "demo-13": { question: "Which country is shaped like a boot?", choices: ["Spain", "Greece", "Italy", "Portugal"], answer: "Italy", mnemonic: "The boot is about to kick the Sicilian football." },
  "demo-14": { question: "How many teeth does an adult human usually have?", choices: ["28", "30", "32", "34"], answer: "32", explanation: "An adult has 32 teeth, wisdom teeth included.", mnemonic: "32 is 4 × 8: eight teeth in each quarter of the jaw." },
  "demo-15": { question: "What is the smallest country in the world?", choices: ["Monaco", "Vatican City", "San Marino", "Liechtenstein"], answer: "Vatican City", mnemonic: "The smallest country fits inside a city: the Vatican is within Rome." },
  "demo-16": { question: "Who formulated the theory of general relativity?", choices: ["Isaac Newton", "Niels Bohr", "Albert Einstein", "Max Planck"], answer: "Albert Einstein" },
  "demo-17": { question: "What is the official currency of Japan?", choices: ["Yuan", "Won", "Yen", "Ringgit"], answer: "Yen", explanation: "Yen, yuan and won come from the same Chinese character, 圓, meaning \"round\".", mnemonic: "Three round coins, one word: yen, yuan and won all mean \"round\"." },
  "demo-18": { question: "How many bones are in the adult human body?", choices: ["186", "206", "226", "246"], answer: "206", explanation: "A baby is born with nearly 300 bones, which fuse as it grows, down to 206.", mnemonic: "More than half of our bones are in the hands and feet: 106 of 206." },
  "demo-19": { question: "Which French king is nicknamed the \"Sun King\"?", choices: ["Louis XIV", "Louis XV", "Louis XVI", "Francis I"], answer: "Louis XIV", mnemonic: "Louis XIV reigned seventy-two years, the longest reign in France: a sun that never set." },
  "demo-20": { question: "What is the highest mountain in the world?", choices: ["K2", "Kangchenjunga", "Everest", "Makalu"], answer: "Everest" },
  "demo-21": { question: "Which gas do plants mainly absorb during photosynthesis?", choices: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], answer: "Carbon dioxide", mnemonic: "Plants take in what we breathe out, and give back what we breathe in." },
  "demo-22": { question: "In which city is the Colosseum?", choices: ["Athens", "Rome", "Naples", "Venice"], answer: "Rome" },
  "demo-23": { question: "What is the name of the dog in \"Tintin\"?", choices: ["Dogmatix", "Rin Tin Can", "Snowy", "Pif"], answer: "Snowy" },
  "demo-24": { question: "How long does Earth take to go once around the Sun?", choices: ["24 hours", "1 month", "1 year", "10 years"], answer: "1 year" },
  "demo-25": { question: "Which instrument measures atmospheric pressure?", choices: ["Thermometer", "Barometer", "Hygrometer", "Anemometer"], answer: "Barometer", explanation: "At sea level, the weight of the air is enough to push mercury 76 cm up a tube.", mnemonic: "BARO-, from the Greek baros, \"weight\": the barometer weighs the air." },
  "demo-26": { question: "Which language has the most native speakers in the world?", choices: ["English", "Spanish", "Mandarin", "Hindi"], answer: "Mandarin" },
  "demo-27": { question: "Who painted \"The Starry Night\"?", choices: ["Claude Monet", "Vincent van Gogh", "Paul Cézanne", "Edgar Degas"], answer: "Vincent van Gogh" },
  "demo-28": { question: "What is the largest hot desert in the world?", choices: ["Kalahari", "Gobi", "Sahara", "Atacama"], answer: "Sahara", mnemonic: "The trap is the word \"hot\": without it, the answer would be Antarctica." },
  "demo-29": { question: "Roughly how long does sunlight take to reach Earth?", choices: ["8 seconds", "8 minutes", "8 hours", "8 days"], answer: "8 minutes" },
  "demo-30": { question: "Which country invented chess, according to the most widely accepted origin?", choices: ["China", "Persia", "India", "Egypt"], answer: "India", mnemonic: "The Indian legend of Sissa: one grain on the first square, two on the second, and the kingdom runs out." },
};

/** Et en espagnol, sur les mêmes règles. */
const ES: Record<string, Traduite> = {
  "demo-1": { question: "¿Cuál es la capital de Australia?", choices: ["Sídney", "Melbourne", "Canberra", "Perth"], answer: "Canberra", explanation: "Sídney y Melbourne se disputaban el título: se construyó una ciudad nueva entre las dos, fundada en 1913.", mnemonic: "La capital es el punto medio, nunca la ciudad más conocida." },
  "demo-2": { question: "¿Cuántos lados tiene un hexágono?", choices: ["5", "6", "7", "8"], answer: "6", explanation: "A Francia la llaman «el Hexágono» por sus seis lados: tres bordean el mar y tres la tierra.", mnemonic: "HEXA significa seis, como las seis patas de un hexápodo." },
  "demo-3": { question: "¿Quién pintó La Gioconda?", choices: ["Miguel Ángel", "Leonardo da Vinci", "Rafael", "Botticelli"], answer: "Leonardo da Vinci" },
  "demo-4": { question: "¿Cuál es el océano más grande del mundo?", choices: ["Atlántico", "Índico", "Ártico", "Pacífico"], answer: "Pacífico", mnemonic: "Todas las tierras del mundo cabrían en el Pacífico, y aún sobraría sitio." },
  "demo-5": { question: "¿En qué año empezó la Revolución francesa?", choices: ["1769", "1789", "1799", "1804"], answer: "1789", explanation: "El 14 de julio de 1789, la toma de la Bastilla desencadena la Revolución francesa.", mnemonic: "1789: las tres últimas cifras van seguidas, 7-8-9. Ninguna otra fecha de la lista sube así." },
  "demo-6": { question: "¿Cuál es el símbolo químico del oro?", choices: ["Ag", "Au", "Fe", "Or"], answer: "Au", explanation: "Los símbolos químicos suelen guardar el latín: Au por aurum, el oro, como Ag por argentum, la plata.", mnemonic: "AUrora: el oro tiene el color del sol que sale." },
  "demo-7": { question: "¿Cuántas personas juegan por equipo en un campo de fútbol?", choices: ["9", "10", "11", "12"], answer: "11", mnemonic: "Una en la portería y luego 4, 4 y 2: la formación clásica suma 11." },
  "demo-8": { question: "¿Quién escribió «Los miserables»?", choices: ["Émile Zola", "Victor Hugo", "Gustave Flaubert", "Honoré de Balzac"], answer: "Victor Hugo" },
  "demo-9": { question: "¿A qué planeta se le llama «el planeta rojo»?", choices: ["Venus", "Júpiter", "Marte", "Saturno"], answer: "Marte", mnemonic: "Marte es rojo como el hierro oxidado de su suelo, y como el dios de la guerra que le da nombre." },
  "demo-10": { question: "¿Cuántos continentes hay si se separan Europa y Asia, y las dos Américas?", choices: ["4", "5", "6", "7"], answer: "7", mnemonic: "Siete continentes, siete días de la semana, siete colores del arcoíris." },
  "demo-11": { question: "¿Cuál es el río más largo del mundo?", choices: ["Amazonas", "Nilo", "Yangtsé", "Misisipi"], answer: "Nilo", explanation: "El Amazonas y el Nilo se disputan el título según cómo se midan; el Nilo sigue siendo la respuesta más aceptada." },
  "demo-12": { question: "¿Quién compuso «La flauta mágica»?", choices: ["Beethoven", "Bach", "Mozart", "Haydn"], answer: "Mozart" },
  "demo-13": { question: "¿Qué país tiene forma de bota?", choices: ["España", "Grecia", "Italia", "Portugal"], answer: "Italia", mnemonic: "La bota le da una patada al balón siciliano." },
  "demo-14": { question: "¿Cuántos dientes suele tener una persona adulta?", choices: ["28", "30", "32", "34"], answer: "32", explanation: "Una persona adulta tiene 32 dientes, contando las muelas del juicio.", mnemonic: "32 es 4 × 8: ocho dientes en cada cuarto de la boca." },
  "demo-15": { question: "¿Cuál es el país más pequeño del mundo?", choices: ["Mónaco", "Ciudad del Vaticano", "San Marino", "Liechtenstein"], answer: "Ciudad del Vaticano", mnemonic: "El país más pequeño cabe dentro de una ciudad: el Vaticano está en Roma." },
  "demo-16": { question: "¿Quién formuló la teoría de la relatividad general?", choices: ["Isaac Newton", "Niels Bohr", "Albert Einstein", "Max Planck"], answer: "Albert Einstein" },
  "demo-17": { question: "¿Cuál es la moneda oficial de Japón?", choices: ["Yuan", "Won", "Yen", "Ringgit"], answer: "Yen", explanation: "Yen, yuan y won vienen del mismo carácter chino, 圓, que significa «redondo».", mnemonic: "Tres monedas redondas, una sola palabra: yen, yuan y won significan «redondo»." },
  "demo-18": { question: "¿Cuántos huesos tiene el cuerpo humano adulto?", choices: ["186", "206", "226", "246"], answer: "206", explanation: "Un bebé nace con casi 300 huesos, que se van soldando al crecer hasta quedar en 206.", mnemonic: "Más de la mitad de los huesos están en las manos y los pies: 106 de 206." },
  "demo-19": { question: "¿A qué rey francés se le llama «el Rey Sol»?", choices: ["Luis XIV", "Luis XV", "Luis XVI", "Francisco I"], answer: "Luis XIV", mnemonic: "Luis XIV reinó setenta y dos años, el reinado más largo de Francia: un sol que no se pone." },
  "demo-20": { question: "¿Cuál es la montaña más alta del mundo?", choices: ["K2", "Kangchenjunga", "Everest", "Makalu"], answer: "Everest" },
  "demo-21": { question: "¿Qué gas absorben sobre todo las plantas en la fotosíntesis?", choices: ["Oxígeno", "Nitrógeno", "Dióxido de carbono", "Hidrógeno"], answer: "Dióxido de carbono", mnemonic: "Las plantas absorben lo que espiramos y devuelven lo que respiramos." },
  "demo-22": { question: "¿En qué ciudad está el Coliseo?", choices: ["Atenas", "Roma", "Nápoles", "Venecia"], answer: "Roma" },
  "demo-23": { question: "¿Cómo se llama el perro de «Tintín»?", choices: ["Ideafix", "Rantanplán", "Milú", "Pif"], answer: "Milú" },
  "demo-24": { question: "¿Cuánto tarda la Tierra en dar una vuelta completa al Sol?", choices: ["24 horas", "1 mes", "1 año", "10 años"], answer: "1 año" },
  "demo-25": { question: "¿Qué instrumento mide la presión atmosférica?", choices: ["Termómetro", "Barómetro", "Higrómetro", "Anemómetro"], answer: "Barómetro", explanation: "Al nivel del mar, el peso del aire basta para hacer subir el mercurio 76 cm en un tubo.", mnemonic: "BARO-, del griego baros, «el peso»: el barómetro pesa el aire." },
  "demo-26": { question: "¿Qué idioma tiene más hablantes nativos en el mundo?", choices: ["Inglés", "Español", "Mandarín", "Hindi"], answer: "Mandarín" },
  "demo-27": { question: "¿Quién pintó «La noche estrellada»?", choices: ["Claude Monet", "Vincent van Gogh", "Paul Cézanne", "Edgar Degas"], answer: "Vincent van Gogh" },
  "demo-28": { question: "¿Cuál es el desierto cálido más grande del mundo?", choices: ["Kalahari", "Gobi", "Sahara", "Atacama"], answer: "Sahara", mnemonic: "La trampa es la palabra «cálido»: sin ella, la respuesta sería la Antártida." },
  "demo-29": { question: "¿Cuánto tarda, más o menos, la luz del Sol en llegar a la Tierra?", choices: ["8 segundos", "8 minutos", "8 horas", "8 días"], answer: "8 minutos" },
  "demo-30": { question: "¿Qué país inventó el ajedrez, según el origen más aceptado?", choices: ["China", "Persia", "India", "Egipto"], answer: "India", mnemonic: "La leyenda india de Sissa: un grano en la primera casilla, dos en la segunda, y el reino no alcanza." },
};

const TRADUITES: Partial<Record<string, Record<string, Traduite>>> = { en: EN, es: ES };

/** Une question de démonstration dans une langue — le français à défaut. */
export function questionDeDemo(question: SessionQuestion, langue: string): SessionQuestion {
  const t = TRADUITES[langue]?.[question.id];
  if (!t) return question;
  return {
    ...question,
    question: t.question,
    choices: t.choices,
    answer: t.answer,
    explanation: t.explanation ?? null,
    mnemonic: t.mnemonic ?? null,
    documentTitle: langue === "es" ? "Preguntas de demostración" : "Demo questions",
  };
}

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
