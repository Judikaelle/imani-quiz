/**
 * Sortir un lot de questions à doter d'une astuce, puis vérifier ce qu'on rend.
 * Le pourquoi et la marche à suivre : lib/corpus/ASTUCES.md.
 *
 *   npm run astuces -- sortir 2     # data/corpus/astuces/lot-02-a-faire.json
 *   npm run astuces -- verifier 2   # lit lib/corpus/astuces/lot-02.json
 *
 * Les deux lisent le dernier export importé (data/corpus/questions-*.json,
 * voir scripts/importer-corpus.ts) : Tony et Pierre doivent partir du même
 * export, sinon leurs lots ne se découpent pas pareil.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { QuestionDuCorpus } from "@/lib/corpus/csv";
import { corpsDe } from "@/lib/corpus/application";
import { type AstuceRendue, besoin, lot, verifierLot } from "@/lib/corpus/lots";

const [commande, brut] = process.argv.slice(2);
const numero = Number(brut);
const nn = String(numero).padStart(2, "0");

const exports = readdirSync(join("data", "corpus")).filter((f) => /^questions-.*\.json$/.test(f)).sort();
if (!exports.length) {
  console.error("Aucun export importé : npm run corpus:importer -- <export.csv>");
  process.exit(1);
}
const source = exports.at(-1)!;
const { questions } = JSON.parse(readFileSync(join("data", "corpus", source), "utf8")) as { questions: QuestionDuCorpus[] };
const leLot = lot(questions, numero);
console.log(`Export : ${source} — lot ${numero} : ${leLot.length} questions`);

if (commande === "sortir") {
  const dossier = join("data", "corpus", "astuces");
  mkdirSync(dossier, { recursive: true });
  const fichier = join(dossier, `lot-${nn}-a-faire.json`);
  const info = (q: QuestionDuCorpus) => corpsDe(q.explanation);
  writeFileSync(
    fichier,
    JSON.stringify(
      leLot.map((q) => ({
        id: q.id,
        niveau: q.niveau,
        besoin: besoin(q),
        question: q.question,
        reponse: q.answer,
        autres: q.choices?.filter((c) => c !== q.answer),
        information: info(q),
        astuceActuelle: q.mnemonic,
      })),
      null,
      1,
    ),
  );
  console.log(`→ ${fichier}\nÀ rendre dans lib/corpus/astuces/lot-${nn}.json`);
} else if (commande === "verifier") {
  const rendu = join("lib", "corpus", "astuces", `lot-${nn}.json`);
  if (!existsSync(rendu)) {
    console.error(`${rendu} n'existe pas.`);
    process.exit(1);
  }
  const rendues = JSON.parse(readFileSync(rendu, "utf8")) as AstuceRendue[];
  const defauts = verifierLot(rendues, leLot);
  const parDessin = Object.groupBy(rendues, (r) => r.dessin);
  console.log(`dessin utile ${parDessin.utile?.length ?? 0} · possible ${parDessin.possible?.length ?? 0} · non ${parDessin.non?.length ?? 0}`);
  console.log(`faits à vérifier : ${rendues.filter((r) => r.aVerifier).length}`);
  if (defauts.length) {
    console.log(`\n${defauts.length} défaut(s) :\n  ${defauts.join("\n  ")}`);
    process.exit(1);
  }
  console.log("Lot conforme.");
} else {
  console.error("Usage : npm run astuces -- sortir <n> | verifier <n>");
  process.exit(1);
}
