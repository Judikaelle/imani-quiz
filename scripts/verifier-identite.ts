/**
 * Les commits sur le départ portent-ils une adresse que GitHub reconnaît ?
 *
 * Lancé par le hook `pre-push`, avant le lint : c'est la vérification la plus
 * rapide et celle dont l'oubli coûte le plus cher — un déploiement bloqué ne
 * se voit qu'en allant lire le tableau de bord de Vercel.
 *
 * On regarde les commits que cette poussée ajoute à la branche distante, et
 * non l'identité configurée : c'est l'adresse ÉCRITE dans le commit que Vercel
 * lit, et elle a pu être posée par un `-c user.email` de passage.
 */
import { execFileSync } from "node:child_process";
import { adressesInconnues, messageDuRefus } from "@/lib/depot/identite";

function git(...args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8" });
}

function commitsSurLeDepart(): string[] {
  try {
    // Ce que la branche distante n'a pas encore. Sans amont — une branche
    // toute neuve — on se rabat sur les vingt derniers : mieux vaut regarder
    // un peu trop que de laisser passer le premier commit d'une branche.
    const amont = git("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}").trim();
    return git("log", "--format=%ae", `${amont}..HEAD`).split("\n");
  } catch {
    return git("log", "--format=%ae", "-20").split("\n");
  }
}

const inconnues = adressesInconnues(commitsSurLeDepart());
if (inconnues.length > 0) {
  console.error(messageDuRefus(inconnues));
  process.exit(1);
}
