/**
 * Remplit la base de questions de Tricky Quiz depuis une sauvegarde de Hyphe.
 *
 * Le pourquoi : docs/superpowers/specs/2026-11-20-transfert-du-corpus-
 * design.md. Ce qui part : lib/corpus/import.ts. Ce script ne fait que lire
 * la sauvegarde, écrire dans la base nommée par TURSO_DATABASE_URL, puis
 * vérifier ce qu'il a écrit. Il ne touche jamais à la base de Hyphe : il n'en
 * lit qu'une sauvegarde, un dossier de JSON.
 *
 *   TURSO_DATABASE_URL=file:./data/questions.db npx tsx scripts/importer-questions.ts \
 *     --sauvegarde <dossier de l'espace> [--base-de-jeu <sauvegarde.sql>] [--ajouter]
 *
 * DEUX MODES.
 * - Par défaut, il REMPLACE : une question déjà là est mise à jour, pas
 *   doublée. C'est le mode d'avant la mise en service, qu'on peut relancer.
 * - `--ajouter` n'écrit que ce qui manque, et ne touche jamais à une question
 *   déjà là : les retouches faites dans Tricky Quiz restent prioritaires.
 *   C'est le mode des nouvelles questions, une fois la base en service.
 * Une base DISTANTE qui a déjà des questions est en service : le mode par
 * défaut y est refusé.
 *
 * `--base-de-jeu` : une sauvegarde de la base de jeu (`npm run sauvegarde`).
 * Les questions de la base de connaissance qu'elle retient partent aussi,
 * sans thème — voir lib/corpus/import.ts.
 *
 * Pas de top-level await : tsx transpile en CJS.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type InStatement } from "@libsql/client";
import { type Ligne, questionsJoueesDans, selectionner, type TablesDeHyphe } from "@/lib/corpus/import";

const TABLES = ["quiz_question", "document", "entity_type", "document_type"] as const;

/** Dans l'ordre d'écriture : ce qui est référencé avant ce qui référence. */
const ORDRE = [
  { table: "entity_type", cle: "id" },
  { table: "document", cle: "id" },
  { table: "document_type", cle: null },
  { table: "quiz_question", cle: "id" },
] as const;

function option(nom: string): string | null {
  const i = process.argv.indexOf(nom);
  if (i === -1) return null;
  const v = process.argv[i + 1];
  if (!v || v.startsWith("--")) throw new Error(`${nom} attend une valeur.`);
  return v;
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  const dossier = option("--sauvegarde");
  if (!url || !dossier) {
    throw new Error(
      [
        "Usage :",
        "  TURSO_DATABASE_URL=file:./data/questions.db npx tsx scripts/importer-questions.ts \\",
        "    --sauvegarde <dossier de l'espace> [--base-de-jeu <sauvegarde.sql>] [--ajouter]",
      ].join("\n"),
    );
  }
  const ajouter = process.argv.includes("--ajouter");
  const locale = url.startsWith("file:");
  console.log(`${locale ? "Base de questions LOCALE" : "Base de questions DISTANTE"} : ${url.split("?")[0]}`);
  console.log(`Mode : ${ajouter ? "AJOUTER — ne touche à aucune question déjà là" : "REMPLACER"}`);

  const tables = Object.fromEntries(
    TABLES.map((t) => [t, JSON.parse(readFileSync(join(dossier, `${t}.json`), "utf8")) as Ligne[]]),
  ) as unknown as TablesDeHyphe;

  const baseDeJeu = option("--base-de-jeu");
  const idsDuCorpus = new Set(tables.quiz_question.map((q) => String(q.id)));
  const jouees = baseDeJeu ? questionsJoueesDans(readFileSync(baseDeJeu, "utf8"), idsDuCorpus) : new Set<string>();
  const s = selectionner(tables, jouees);

  const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

  const [{ n: dejaLa }] = (await db.execute("SELECT count(*) AS n FROM quiz_question")).rows as unknown as { n: number }[];
  if (!ajouter && !locale && Number(dejaLa) > 0) {
    throw new Error(
      `Cette base distante a déjà ${dejaLa} questions : elle est en service. ` +
        "Le remplacement y écraserait les retouches faites dans Tricky Quiz. Relancer avec --ajouter.",
    );
  }

  const lignes: Record<string, Ligne[]> = {
    entity_type: s.themes,
    document: s.documents,
    document_type: s.liaisons,
    quiz_question: s.questions,
  };

  const instructions: InStatement[] = [];
  for (const { table, cle } of ORDRE) {
    // Seules les colonnes que la table cible connaît : la sauvegarde de Hyphe
    // peut en porter que Tricky Quiz n'a pas, et l'inverse.
    const connues = new Set((await db.execute(`PRAGMA table_info(${table})`)).rows.map((r) => String(r.name)));
    for (const ligne of lignes[table]) {
      const colonnes = Object.keys(ligne).filter((c) => connues.has(c));
      const valeurs = colonnes.map((c) => (ligne[c] === undefined ? null : ligne[c])) as (string | number | null)[];
      const liste = colonnes.map((c) => `"${c}"`).join(", ");
      const trous = colonnes.map(() => "?").join(", ");
      // Jamais INSERT OR REPLACE : il supprime avant de réinsérer, et une
      // suppression part en cascade vers ce qui référence la ligne.
      const suite =
        ajouter || cle === null
          ? " ON CONFLICT DO NOTHING"
          : ` ON CONFLICT("${cle}") DO UPDATE SET ${colonnes
              .filter((c) => c !== cle)
              .map((c) => `"${c}" = excluded."${c}"`)
              .join(", ")}`;
      instructions.push({ sql: `INSERT INTO ${table} (${liste}) VALUES (${trous})${suite}`, args: valeurs });
    }
  }
  await db.batch(instructions, "write");

  // La vérification : relire ce qui a été écrit, et le comparer à la source.
  const compte = async (table: string) =>
    Number(((await db.execute(`SELECT count(*) AS n FROM ${table}`)).rows[0] as unknown as { n: number }).n);
  console.log(`\nÉcrit et relu :`);
  for (const { table } of ORDRE) console.log(`  ${table.padEnd(14)} ${String(lignes[table].length).padStart(5)} envoyées · ${await compte(table)} en base`);

  const connues = new Set((await db.execute("PRAGMA table_info(quiz_question)")).rows.map((r) => String(r.name)));
  const relues = new Map(
    (await db.execute("SELECT * FROM quiz_question")).rows.map((r) => [String(r.id), r as unknown as Ligne]),
  );
  const differentes = s.questions.filter((q) => {
    const r = relues.get(String(q.id));
    if (!r) return true;
    return Object.keys(q)
      .filter((c) => connues.has(c))
      .some((c) => String(q[c] ?? "") !== String(r[c] ?? ""));
  });
  if (ajouter) {
    console.log(`\n${differentes.length} question(s) diffèrent de la sauvegarde — attendu en mode AJOUTER : les retouches de Tricky Quiz sont gardées.`);
  } else if (differentes.length) {
    throw new Error(`${differentes.length} question(s) relues ne sont pas celles de la sauvegarde : ${differentes.slice(0, 3).map((q) => q.id).join(", ")}…`);
  } else {
    console.log(`\nLes ${s.questions.length} questions relues sont identiques à la sauvegarde, champ par champ.`);
  }
  if (s.horsCulture.length) {
    console.log(`\n${s.horsCulture.length} question(s) de la base de connaissance emportées parce que déjà jouées, sans thème :`);
    for (const id of s.horsCulture) console.log(`  ${id}`);
  }
}

main();
