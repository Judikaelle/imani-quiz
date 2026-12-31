/**
 * Sème de quoi jouer les parcours : trois thèmes de culture générale dans la
 * base de contenu jetable. Tous les comptes les jouent, invités compris depuis
 * le 9 décembre 2026 — avant, le compte de démonstration tirait dans le code
 * et ne voyait jamais de thème.
 *
 * Idempotent : relancé, il ne duplique rien.
 */
import { exigerUneBaseLocale } from "@/lib/db/cible";
import { getDb } from "@/lib/db/client";
import { document, documentType, entityType, questionTraduction, quizQuestion } from "@/lib/db/schema";

const THEMES = [
  { slug: "cg-histoire", nom: "Histoire", en: "History", es: "Historia" },
  { slug: "cg-geographie", nom: "Géographie", en: "Geography", es: "Geografía" },
  { slug: "cg-sciences", nom: "Sciences", en: "Science", es: "Ciencias" },
];

async function main() {
  // Des questions fabriquées n'ont rien à faire dans la base de Hyphe.
  exigerUneBaseLocale(process.env.TURSO_DATABASE_URL, "Semis des parcours");
  const db = getDb();
  for (const theme of THEMES) {
    const typeId = `type-${theme.slug}`;
    const docId = `doc-${theme.slug}`;
    await db.insert(entityType).values({ id: typeId, slug: theme.slug, name: theme.nom }).onConflictDoNothing().run();
    await db
      .insert(document)
      .values({ id: docId, title: theme.nom, slug: docId, contentJson: {} })
      .onConflictDoNothing()
      .run();
    await db.insert(documentType).values({ documentId: docId, typeId }).onConflictDoNothing().run();
    for (let i = 0; i < 8; i++) {
      // La dernière de chaque thème est volontairement interminable : le
      // corpus en contient, et c'est le genre de question qui poussait la
      // mise en page hors de l'écran. Trois parcours la jouent exprès : deux
      // dans duel.spec.ts, hors de la porte, et un dans erreurs.spec.ts.
      const longue = i === 7;
      const fiche = {
          id: `${theme.slug}-q${i}`,
          documentId: docId,
          mode: "qcm" as const,
          question: longue
            ? "Quelle est la différence entre un animal homéotherme (endotherme) et un animal poïkilotherme (ectotherme), et pourquoi cette distinction compte-t-elle en physiologie comparée ?"
            : `${theme.nom} — question ${i + 1} ?`,
          // Les lettres en tête, y compris sur la question longue : un parcours
          // qui veut se tromper à coup sûr vise « B », et la question longue
          // n'en avait pas. Il dépendait donc du tirage, et échouait le jour
          // où elle sortait — sans rien avoir à dire sur le jeu.
          choices: longue
            ? [
                "A) L'homéotherme maintient une température interne constante grâce à sa propre production de chaleur ; le poïkilotherme dépend de la température du milieu extérieur",
                "B) Cette distinction ne s'applique qu'aux plantes, jamais aux animaux",
                "C) L'homéotherme vit dans l'eau et le poïkilotherme sur la terre ferme",
                "D) Les deux termes désignent exactement la même chose en biologie moderne",
              ]
            : ["A", "B", "C", "D"],
          answer: longue
            ? "A) L'homéotherme maintient une température interne constante grâce à sa propre production de chaleur ; le poïkilotherme dépend de la température du milieu extérieur"
            : "A",
          // Une explication comme le corpus en produit : une description, une
          // grandeur, sa source, et une adresse sans la moindre coupure où
          // revenir à la ligne. L'adresse débordait de la carte au projecteur ;
          // la grandeur est ce que les écrans mettent en gras, et sans elle
          // aucun parcours ne pourrait vérifier qu'ils le font.
          // En deux paragraphes, la source à part, comme le corpus de Hyphe :
          // c'est ce retour à la ligne que le formulaire de retouche du debug
          // renvoyait en CRLF, et qu'un parcours garde maintenant.
          explanation:
            "Une explication de contrôle, assez longue pour tenir sur deux lignes dans la carte, et qui porte une grandeur : 90 % des cas s'y rangent.\n\nSource : https://fr.wikipedia.org/wiki/Jeux_olympiques_d%27%C3%A9t%C3%A9_de_1896",
      };
      await db
        .insert(quizQuestion)
        .values(fiche)
        // Mise à jour, et non ignorée : l'intégration continue part d'une base
        // vierge, mais pas une machine de développement. Modifier une question
        // du semis n'y produisait donc aucun effet, et le parcours continuait
        // de jouer l'ancien texte — un piège qui coûte une demi-heure avant
        // qu'on ne soupçonne la graine.
        .onConflictDoUpdate({ target: quizQuestion.id, set: fiche })
        .run();
      // Et ses traductions : une partie ouverte en anglais ne tire que les
      // questions traduites, et le parcours anglais n'aurait rien à jouer.
      const traduction = {
        questionId: fiche.id,
        langue: "en",
        statut: "traduite" as const,
        question: longue
          ? "What is the difference between a homeothermic (endothermic) and a poikilothermic (ectothermic) animal, and why does the distinction matter in comparative physiology?"
          : `${theme.en} — question ${i + 1}?`,
        choices: longue
          ? [
              "A) A homeotherm keeps a constant body temperature with its own heat; a poikilotherm follows its surroundings",
              "B) The distinction applies only to plants, never to animals",
              "C) A homeotherm lives in water, a poikilotherm on dry land",
              "D) Both terms mean exactly the same thing in modern biology",
            ]
          : ["A", "B", "C", "D"],
        answer: longue ? "A) A homeotherm keeps a constant body temperature with its own heat; a poikilotherm follows its surroundings" : "A",
        explanation:
          "A control explanation, long enough to wrap onto two lines in the card, carrying a quantity: 90% of cases fall here.\n\nSource: https://en.wikipedia.org/wiki/1896_Summer_Olympics",
        lot: "e2e",
      };
      const espagnole = {
        ...traduction,
        langue: "es",
        question: `${theme.es} — pregunta ${i + 1}`,
        choices: ["A", "B", "C", "D"],
        answer: "A",
        explanation: "Una explicación de control: el 90 % de los casos entran aquí.\n\nFuente: https://es.wikipedia.org/wiki/Anexo",
      };
      for (const t of [traduction, espagnole]) {
        await db
          .insert(questionTraduction)
          .values(t)
          .onConflictDoUpdate({ target: [questionTraduction.questionId, questionTraduction.langue], set: t })
          .run();
      }
    }
  }
  console.log(`Semé : ${THEMES.length} thèmes de ${8} questions.`);
}

main();
