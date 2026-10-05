/**
 * Sème de quoi jouer un parcours sur un compte ordinaire.
 *
 * Le compte de démonstration tire ses questions du code et ne voit jamais de
 * thème : l'écran de choix par manche lui est donc invisible, et le parcours
 * qui le vérifie ne pouvait que s'ignorer lui-même. Ce semis donne trois
 * thèmes de culture générale à la base de contenu jetable, pour qu'un second
 * compte y accède réellement.
 *
 * Idempotent : relancé, il ne duplique rien.
 */
import { exigerUneBaseLocale } from "@/lib/db/cible";
import { getDb } from "@/lib/db/client";
import { document, documentType, entityType, quizQuestion } from "@/lib/db/schema";

const THEMES = [
  { slug: "cg-histoire", nom: "Histoire" },
  { slug: "cg-geographie", nom: "Géographie" },
  { slug: "cg-sciences", nom: "Sciences" },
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
    }
  }
  console.log(`Semé : ${THEMES.length} thèmes de ${8} questions.`);
}

main();
