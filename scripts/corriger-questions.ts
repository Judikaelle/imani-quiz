/**
 * Corriger des questions du corpus d'après un fichier de corrections vérifiées.
 *
 *   npm run questions:corriger -- lib/corpus/corrections/<fichier>.json            # à blanc
 *   npm run questions:corriger -- lib/corpus/corrections/<fichier>.json --ecrire   # écrit, après `npm run sauvegarde`
 *
 * Chaque entrée porte `fr` — les seuls champs qui changent, au nom du schéma —,
 * ses sources et une phrase qui dit pourquoi. Elle est jugée comme une retouche
 * de Debug › Corpus (lib/debug/retouche-regles.ts) : une seule entrée refusée,
 * et rien n'est écrit. La note de vérification gagne en tête qui a corrigé,
 * quand, pourquoi et contre quoi ; la note d'avant reste dessous. Chaque
 * écriture se consigne au journal des retouches.
 *
 * `--par <nom>` signe le journal ; « claude » par défaut, puisque ces fichiers
 * sont écrits avec Claude — ce n'est pas une vérification à la main.
 *
 * Sur une base distante, `--ecrire` exige une sauvegarde de la base de
 * questions de moins de deux heures (data/sauvegardes).
 *
 * Pas de top-level await : tsx transpile en CJS.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { estLocale, exigerUneBaseDeQuestionsDeTricky } from "@/lib/db/cible";
import { getDb } from "@/lib/db/client";
import { questionRetouche, quizQuestion } from "@/lib/db/schema";
import { lireEtat } from "@/lib/debug/retouche";
import { changementsEntre, type EtatQuestion, saisieDe, valider } from "@/lib/debug/retouche-regles";
import { getDuelDb } from "@/lib/duel/db";

interface Correction {
  id: string;
  fr: Partial<Pick<EtatQuestion, "question" | "choices" | "answer" | "choiceNotes" | "explanation" | "mnemonic">> | null;
  sources: string[];
  resume: string;
}

const args = process.argv.slice(2);
const fichier = args.find((a) => a.endsWith(".json"));
const ecrire = args.includes("--ecrire");
const par = args.includes("--par") ? args[args.indexOf("--par") + 1] : "claude";
const DEUX_HEURES = 2 * 60 * 60 * 1000;

function sortir(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  if (!fichier) sortir("Quel fichier ? npm run questions:corriger -- lib/corpus/corrections/<fichier>.json");
  const corrections = (JSON.parse(readFileSync(fichier, "utf8")) as Correction[]).filter((c) => c.fr);

  const url = exigerUneBaseDeQuestionsDeTricky(process.env.TURSO_DATABASE_URL, "Corriger des questions");
  console.log(`${estLocale(url) ? "Base de questions LOCALE :" : "Base de questions DISTANTE :"} ${url.split("?")[0]}`);
  if (ecrire && !estLocale(url)) {
    const dossier = join("data", "sauvegardes");
    const recentes = readdirSync(dossier, { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.startsWith("questions-"))
      .filter((f) => Date.now() - statSync(join(dossier, f.name)).mtimeMs < DEUX_HEURES);
    if (!recentes.length) sortir("Aucune sauvegarde de la base de questions de moins de deux heures : npm run sauvegarde, puis relancer.");
  }

  // Tout juger d'abord : un fichier n'écrit jamais à moitié.
  const plan = [];
  const refus: string[] = [];
  for (const c of corrections) {
    if (!c.resume?.trim()) refus.push(`${c.id} : pas de résumé`);
    const lu = await lireEtat(c.id);
    if (!lu) {
      refus.push(`${c.id} : absente de la base`);
      continue;
    }
    const jugee = valider(saisieDe({ ...lu.etat, ...c.fr }), lu.etat.mode);
    if ("erreurs" in jugee) {
      refus.push(`${c.id} : ${jugee.erreurs.join(" ; ")}`);
      continue;
    }
    const changements = changementsEntre(lu.etat, jugee.etat);
    if (Object.keys(changements).length) plan.push({ c, jugee: jugee.etat, changements });
  }
  if (refus.length) sortir(`Des corrections sont refusées, rien n'est écrit :\n  ${refus.join("\n  ")}`);

  console.log(`\n${corrections.length} correction(s) dans ${fichier} — ${ecrire ? "ÉCRITURE" : "À BLANC, rien n'est écrit"} :`);
  console.log(`  ${plan.length} à écrire, ${corrections.length - plan.length} déjà à jour`);
  for (const { c, changements } of plan) console.log(`  ${c.id.slice(0, 8)} ${Object.keys(changements).join(", ").padEnd(28)} ${c.resume.slice(0, 90)}`);
  if (!ecrire) {
    console.log("\nPour écrire : npm run sauvegarde, puis la même commande avec --ecrire");
    return;
  }

  const date = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
  for (const { c, jugee, changements } of plan) {
    const avant = await getDb().select({ note: quizQuestion.factCheckNote }).from(quizQuestion).where(eq(quizQuestion.id, c.id)).get();
    const tete = `Corrigée par ${par.charAt(0).toUpperCase() + par.slice(1)}, le ${date} : ${c.resume.trim()}${c.sources.length ? `\nSources : ${c.sources.join(" ; ")}` : ""}`;
    const note = avant?.note?.trim() ? `${tete}\n\n${avant.note.trim()}` : tete;
    const valeurs = Object.fromEntries(Object.keys(changements).map((k) => [k, jugee[k as keyof EtatQuestion]]));
    await getDb()
      .update(quizQuestion)
      .set({ ...valeurs, factCheckNote: note })
      .where(eq(quizQuestion.id, c.id))
      .run();
    await getDuelDb()
      .insert(questionRetouche)
      .values({ questionId: c.id, username: par, changements: { ...changements, factCheckNote: { avant: avant?.note ?? null, apres: note } } })
      .run();
  }
  console.log(`\n${plan.length} question(s) corrigée(s), chacune consignée au journal des retouches.`);
}

main().catch((e) => sortir(e instanceof Error ? e.message : String(e)));
