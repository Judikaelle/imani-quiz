// Le juge d'allure : un modèle de vision regarde la photo de chaque dessin d'un lot et dit
// s'il y reconnaît le sujet annoncé (champ `sujet` de la question).
//   node allure.js lots/lot-07.js            tout le lot
//   node allure.js lots/lot-07.js phalanges  un seul dessin
// Il passe par `regarder` (le Qwen3.5-9B de LM Studio, sur le processeur) : environ 40 s par
// dessin. Le modèle est fiable pour les formes et ce qu'elles représentent, PAS pour compter
// ni comparer des longueurs : pour ça, ce sont `compte` et --decrire qui font foi.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");
const ici = __dirname;

const [fichier, seul] = process.argv.slice(2);
if (!fichier) { console.log("node allure.js lots/lot-NN.js [nom]"); process.exit(2); }
const c = vm.createContext({});
for (const f of ["moteur.js", "pinceaux.js", fichier]) vm.runInContext(fs.readFileSync(path.resolve(ici, f), "utf8"), c);
const lot = vm.runInContext("LOTS[0]", c);
const questions = lot.QUESTIONS.filter((q) => !seul || q.dessin === seul);

const noms = questions.map((q) => q.dessin);
execFileSync("node", [path.join(ici, "photo.js"), ...noms], { stdio: "inherit" });

let non = 0;
for (const q of questions) {
  if (!q.sujet) { console.log(`! « ${q.court} » : pas de « sujet », rien à juger`); continue; }
  const photo = path.join(ici, "photos", q.dessin + ".png");
  const question = `This is a quiz illustration made only of dots. Answer in exactly two lines.
Line 1 starts with "SEES:" and says what the drawing depicts, in at most 15 words.
Line 2 starts with "MATCH:" then YES or NO: would a person immediately recognize this as: ${q.sujet}?`;
  let r = "";
  try { r = execFileSync("regarder", [photo, question], { encoding: "utf8", timeout: 240000 }); }
  catch (e) { console.log(`✖ « ${q.court} » : le modèle de vision n'a pas répondu (${(e.stderr || e.message).toString().split("\n")[0]})`); non++; continue; }
  const voit = (r.match(/SEES:\s*(.+)/i) || [, r.trim().split("\n").pop()])[1].trim();
  const oui = /MATCH:\s*YES/i.test(r);
  if (!oui) non++;
  console.log(`${oui ? "✓" : "✖"} « ${q.court} » — attendu : ${q.sujet}\n    le modèle voit : ${voit}`);
}
console.log(non ? `✖ ${non} dessin(s) où le sujet ne se reconnaît pas` : "✓ tous les sujets se reconnaissent");
if (non) process.exitCode = 1;
