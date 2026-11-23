/**
 * Le dossier qu'on s'apprête à servir est-il exactement main, signé de qui
 * peut déployer, et la production a-t-elle reçu ses migrations ?
 *
 * Lancé par npm avant `npm run deployer` (le script `predeployer`, qui charge
 * .env.secrets.local) : un refus arrête la commande avant que Vercel ne
 * reçoive quoi que ce soit. Les règles, et pourquoi chacune : voir
 * lib/depot/deploiement.ts.
 *
 * origin/main est relu d'abord, et non pris tel qu'on l'avait vu en poussant :
 * un commit de Tony arrivé depuis serait retiré de la production par ce
 * déploiement. La base de jeu, elle, n'est que lue : la liste des migrations
 * qu'elle a reçues, rien d'autre.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { estUneBaseDeQuestionsDeTricky } from "@/lib/db/cible";
import {
  ecartDeMigrations,
  type EtatAvantDeploiement,
  type MigrationDuDepot,
  refusDuDeploiement,
} from "@/lib/depot/deploiement";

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

/** Ce qu'une base n'a pas reçu des migrations d'un dossier du dépôt ; null si elle n'a pas pu être lue. */
async function migrations(
  url: string,
  dossier: string,
  authToken: string | undefined,
): Promise<EtatAvantDeploiement["migrations"]> {
  try {
    const journal = JSON.parse(readFileSync(`${dossier}/meta/_journal.json`, "utf8")) as {
      entries: MigrationDuDepot[];
    };
    const db = createClient({ url, authToken });
    const lignes = await db.execute("select created_at from __drizzle_migrations");
    return ecartDeMigrations(
      journal.entries,
      lignes.rows.map((r) => r.created_at as number | string | bigint),
    );
  } catch {
    return null;
  }
}

async function main() {
  const url = process.env.TURSO_DUEL_DATABASE_URL;
  const questions = process.env.TURSO_DATABASE_URL;
  const refus = refusDuDeploiement({
    nonCommites: git("status", "--porcelain").split("\n").filter((ligne) => ligne.trim() !== ""),
    ecart: ecart(),
    auteurDeTete: git("log", "-1", "--format=%ae"),
    baseDeJeu: url ? url.split("?")[0] : null,
    migrations: url ? await migrations(url, "lib/db/duel-migrations", process.env.TURSO_DUEL_AUTH_TOKEN) : null,
    baseDeQuestions: questions ? questions.split("?")[0] : null,
    migrationsDesQuestions:
      questions && estUneBaseDeQuestionsDeTricky(questions)
        ? await migrations(questions, "lib/db/migrations", process.env.TURSO_AUTH_TOKEN)
        : null,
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

  console.log(
    `Déploiement possible : ${git("log", "-1", "--format=%h %s").trim()} — c'est origin/main, signé du compte, et la base de jeu comme la base de questions ont reçu toutes leurs migrations.`,
  );
}

main();
