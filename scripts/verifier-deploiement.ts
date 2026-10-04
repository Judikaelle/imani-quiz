/**
 * Le dossier qu'on s'apprête à servir est-il exactement main, signé de qui
 * peut déployer ?
 *
 * Lancé par npm avant `npm run deployer` (le script `predeployer`) : un refus
 * arrête la commande avant que Vercel ne reçoive quoi que ce soit. Les règles,
 * et pourquoi chacune : voir lib/depot/deploiement.ts.
 *
 * origin/main est relu d'abord, et non pris tel qu'on l'avait vu en poussant :
 * un commit de Tony arrivé depuis serait retiré de la production par ce
 * déploiement.
 */
import { execFileSync } from "node:child_process";
import { type EtatAvantDeploiement, refusDuDeploiement } from "@/lib/depot/deploiement";

function git(...args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function ecart(): EtatAvantDeploiement["ecart"] {
  try {
    git("fetch", "--quiet", "origin", "main");
    const [enAvance, enRetard] = git("rev-list", "--left-right", "--count", "HEAD...origin/main")
      .trim()
      .split(/\s+/)
      .map(Number);
    return Number.isInteger(enAvance) && Number.isInteger(enRetard) ? { enAvance, enRetard } : null;
  } catch {
    return null;
  }
}

const refus = refusDuDeploiement({
  nonCommites: git("status", "--porcelain").split("\n").filter((ligne) => ligne.trim() !== ""),
  ecart: ecart(),
  auteurDeTete: git("log", "-1", "--format=%ae"),
});

if (refus.length > 0) {
  console.error(
    [
      "Déploiement refusé : rien n'a été envoyé à Vercel.",
      "",
      ...refus.flatMap((r) => [r, ""]),
      "Passer outre reste possible, en le disant : npm run deployer --ignore-scripts",
    ].join("\n"),
  );
  process.exit(1);
}

console.log(`Déploiement possible : ${git("log", "-1", "--format=%h %s").trim()} — c'est origin/main, signé du compte.`);
