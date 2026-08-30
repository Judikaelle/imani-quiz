/**
 * Dans quelle livraison écrire, aujourd'hui.
 *
 * La règle — une entrée va dans une livraison datée du jour où on l'écrit —
 * s'oublie exactement là où elle compte : au moment d'ajouter une ligne à un
 * tableau qui en contient déjà cent, sous une date qu'on ne relit pas. Elle a
 * été enfreinte deux fois, dont une par franchissement de minuit : le travail
 * d'une soirée commité à 00 h 10 s'est retrouvé daté du lendemain.
 *
 * D'où cette commande, à lancer avant de toucher au journal :
 *   npm run journal
 */
import { CHANGELOG } from "@/lib/changelog";

function dateLocale(d = new Date()): string {
  // Pas toISOString() : il rend la date UTC, qui n'est pas celle de la
  // personne qui écrit — c'est précisément ce qui a décalé une livraison.
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function suivante(version: string, cran: "corrections" | "jeu"): string {
  const [maj, min, corr] = version.split(".").map(Number);
  return cran === "jeu" ? `${maj}.${min + 1}.0` : `${maj}.${min}.${corr + 1}`;
}

const aujourdhui = dateLocale();
const derniere = CHANGELOG[0];

console.log(`Nous sommes le ${aujourdhui}.`);
console.log(`Dernière livraison : v${derniere.version} du ${derniere.date} — « ${derniere.title} ».`);
console.log("");

if (derniere.date === aujourdhui) {
  console.log(`→ Compléter la livraison v${derniere.version}, elle est bien datée d'aujourd'hui.`);
} else {
  console.log("→ Ouvrir une nouvelle livraison en tête du tableau :");
  console.log(`     date: "${aujourdhui}"`);
  console.log(`     version: "${suivante(derniere.version, "corrections")}"  si la journée n'apporte rien de neuf à jouer`);
  console.log(`     version: "${suivante(derniere.version, "jeu")}"  si elle apporte un écran, une mécanique, une façon de jouer`);
  console.log("");
  console.log("   Et reporter la même version dans package.json.");
}
