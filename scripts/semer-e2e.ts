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
import { getDb } from "@/lib/db/client";
import { document, documentType, entityType, quizQuestion } from "@/lib/db/schema";

const THEMES = [
  { slug: "cg-histoire", nom: "Histoire" },
  { slug: "cg-geographie", nom: "Géographie" },
  { slug: "cg-sciences", nom: "Sciences" },
];

async function main() {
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
      // mise en page hors de l'écran. Un parcours la joue (voir duel.spec.ts).
      const longue = i === 7;
      await db
        .insert(quizQuestion)
        .values({
          id: `${theme.slug}-q${i}`,
          documentId: docId,
          mode: "qcm",
          question: longue
            ? "Quelle est la différence entre un animal homéotherme (endotherme) et un animal poïkilotherme (ectotherme), et pourquoi cette distinction compte-t-elle en physiologie comparée ?"
            : `${theme.nom} — question ${i + 1} ?`,
          choices: longue
            ? [
                "L'homéotherme maintient une température interne constante grâce à sa propre production de chaleur ; le poïkilotherme dépend de la température du milieu extérieur",
                "Cette distinction ne s'applique qu'aux plantes, jamais aux animaux",
                "L'homéotherme vit dans l'eau et le poïkilotherme sur la terre ferme",
                "Les deux termes désignent exactement la même chose en biologie moderne",
              ]
            : ["A", "B", "C", "D"],
          answer: longue
            ? "L'homéotherme maintient une température interne constante grâce à sa propre production de chaleur ; le poïkilotherme dépend de la température du milieu extérieur"
            : "A",
          // Une explication comme le corpus en produit : une description, sa
          // source, et une adresse sans la moindre coupure où revenir à la
          // ligne. C'est elle qui débordait de la carte au projecteur, et
          // c'est elle qui garde le parcours honnête.
          explanation:
            "Une explication de contrôle, assez longue pour tenir sur deux lignes dans la carte. Source : https://fr.wikipedia.org/wiki/Jeux_olympiques_d%27%C3%A9t%C3%A9_de_1896",
        })
        .onConflictDoNothing()
        .run();
    }
  }
  console.log(`Semé : ${THEMES.length} thèmes de ${8} questions.`);
}

main();
