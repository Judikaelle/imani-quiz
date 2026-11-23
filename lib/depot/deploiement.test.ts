import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { ecartDeMigrations, type EtatAvantDeploiement, refusDuDeploiement } from "@/lib/depot/deploiement";

/** Le dossier tel qu'il doit être pour servir : main, à jour, signé de Pierre, et une production migrée. */
const PRET: EtatAvantDeploiement = {
  nonCommites: [],
  ecart: { enAvance: 0, enRetard: 0 },
  auteurDeTete: "42570219+Judikaelle@users.noreply.github.com\n",
  baseDeJeu: "libsql://jeu-pierre.turso.io",
  migrations: { aAppliquer: [], sautees: [] },
  baseDeQuestions: "libsql://tricky-quiz-questions-judikaelle.aws-eu-west-1.turso.io",
  migrationsDesQuestions: { aAppliquer: [], sautees: [] },
};

describe("ce que `npm run deployer` vérifie avant de téléverser", () => {
  it("laisse partir le dossier qui est exactement main, signé de Pierre", () => {
    assert.deepEqual(refusDuDeploiement(PRET), []);
  });

  it("refuse un dossier qui porte autre chose que ses commits, et nomme les fichiers", () => {
    // `vercel deploy` téléverse le DOSSIER : une retouche jamais commitée
    // partait en production sans que main la porte ni que le hook l'ait vue.
    const refus = refusDuDeploiement({ ...PRET, nonCommites: [" M lib/nav/routes.ts", "?? brouillon.ts"] });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /lib\/nav\/routes\.ts/);
    assert.match(refus[0], /brouillon\.ts/);
  });

  it("refuse des commits que la poussée n'a pas encore vérifiés", () => {
    const refus = refusDuDeploiement({ ...PRET, ecart: { enAvance: 2, enRetard: 0 } });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /2 commits/);
    assert.match(refus[0], /pouss/);
  });

  it("refuse un dossier en retard sur main, qui retirerait de la production ce qu'on n'a pas tiré", () => {
    const refus = refusDuDeploiement({ ...PRET, ecart: { enAvance: 0, enRetard: 1 } });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /1 commit /);
    assert.match(refus[0], /tirer/i);
  });

  it("refuse quand l'écart avec origin/main n'a pas pu être lu", () => {
    assert.equal(refusDuDeploiement({ ...PRET, ecart: null }).length, 1);
  });

  it("refuse un commit de tête que Vercel ne relie pas au compte, même bon pour le dépôt", () => {
    // Le 19 septembre : un `git pull` a mis un commit de Tony en tête, et
    // `vercel deploy` a affiché « Building… » pendant une heure. Son adresse
    // est pourtant bien celle du dépôt — c'est le compte qui n'en admet qu'une.
    const refus = refusDuDeploiement({ ...PRET, auteurDeTete: "280018317+BiasedMonkey@users.noreply.github.com" });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /280018317+BiasedMonkey@users.noreply.github.com/);
  });

  it("lit l'adresse comme git la rend : casse et espaces n'y changent rien", () => {
    assert.deepEqual(refusDuDeploiement({ ...PRET, auteurDeTete: "  42570219+Judikaelle@users.noreply.github.com \n" }), []);
  });

  it("dit tout ce qui ne va pas d'un coup, plutôt qu'un refus à la fois", () => {
    const refus = refusDuDeploiement({
      ...PRET,
      nonCommites: ["?? note.md"],
      ecart: { enAvance: 1, enRetard: 3 },
      auteurDeTete: "280018317+BiasedMonkey@users.noreply.github.com",
    });
    assert.equal(refus.length, 4);
  });

  it("refuse de servir un code dont la production n'a pas reçu les migrations, et dit quoi lancer", () => {
    // Découvert le 4 octobre : la 0.53.1 tournait en production sans sa
    // migration 0013, et toute page de partie tombait sur une colonne absente.
    const refus = refusDuDeploiement({ ...PRET, migrations: { aAppliquer: ["0013_version-du-chrono"], sautees: [] } });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /0013_version-du-chrono/);
    assert.match(refus[0], /migrate-duel\.ts/);
    assert.match(refus[0], /sauvegarde/);
  });

  it("refuse une migration que le migrateur sauterait, et dit pourquoi migrer n'y suffit pas", () => {
    const refus = refusDuDeploiement({ ...PRET, migrations: { aAppliquer: [], sautees: ["0012_signalements"] } });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /0012_signalements/);
    assert.match(refus[0], /renuméroter/i);
  });

  it("refuse quand la base de production n'a pas pu être lue", () => {
    assert.equal(refusDuDeploiement({ ...PRET, migrations: null }).length, 1);
  });

  it("refuse quand aucune base de jeu n'est déclarée, d'un seul motif", () => {
    assert.equal(refusDuDeploiement({ ...PRET, baseDeJeu: null, migrations: null }).length, 1);
  });

  it("refuse une base de jeu locale : une variable du shell a pris le pas sur le fichier", () => {
    const refus = refusDuDeploiement({ ...PRET, baseDeJeu: "file:./data/duel.db" });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /locale/);
  });

  it("refuse aussi quand la base de QUESTIONS n'a pas reçu une migration, et dit la sienne", () => {
    // Depuis le 23 novembre 2026, la production lit les questions dans une
    // base à Tricky Quiz, migrée à la main comme la base de jeu.
    const refus = refusDuDeploiement({
      ...PRET,
      migrationsDesQuestions: { aAppliquer: ["0035_astuce"], sautees: [] },
    });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /base de questions/);
    assert.match(refus[0], /0035_astuce/);
    assert.match(refus[0], /lib\/db\/migrate\.ts/);
    assert.doesNotMatch(refus[0], /migrate-duel/);
  });

  it("refuse une base de questions qui n'est pas celle de Tricky Quiz : le fichier vise encore Hyphe", () => {
    const refus = refusDuDeploiement({ ...PRET, baseDeQuestions: "libsql://hyphe-pierre.turso.io", migrationsDesQuestions: null });
    assert.equal(refus.length, 1);
    assert.match(refus[0], /hyphe-pierre\.turso\.io/);
    assert.match(refus[0], /\.env\.secrets\.local/);
  });

  it("refuse quand aucune base de questions n'est déclarée, d'un seul motif", () => {
    assert.equal(refusDuDeploiement({ ...PRET, baseDeQuestions: null, migrationsDesQuestions: null }).length, 1);
  });

  it("passe avant chaque `npm run deployer`, par le script que npm lance de lui-même", () => {
    // Un script npm se retire en trois secondes, et rien d'autre ne
    // vérifierait ce qui part en production.
    const { scripts } = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    assert.match(scripts.predeployer ?? "", /scripts\/verifier-deploiement\.ts/);
  });
});

describe("ce que la production a reçu des migrations du dépôt", () => {
  const DEPOT = [
    { tag: "0011_fancy_eddie_brock", when: 1_000 },
    { tag: "0012_signalements", when: 2_000 },
    { tag: "0013_version-du-chrono", when: 3_000 },
  ];

  it("ne trouve rien à redire à une base qui a tout reçu", () => {
    assert.deepEqual(ecartDeMigrations(DEPOT, [1_000, 2_000, 3_000]), { aAppliquer: [], sautees: [] });
  });

  it("nomme la migration que la production n'a pas reçue", () => {
    // Le cas du 4 octobre : treize migrations sur quatorze.
    assert.deepEqual(ecartDeMigrations(DEPOT, [1_000, 2_000]), { aAppliquer: ["0013_version-du-chrono"], sautees: [] });
  });

  it("met à part celle qui est plus ancienne que la dernière appliquée : le migrateur la sauterait", () => {
    // drizzle n'applique que ce qui suit sa dernière ligne. Une migration
    // renumérotée en dessous ne partirait jamais, et `migrate-duel.ts`
    // répondrait pourtant « Migrations de jeu appliquées ».
    assert.deepEqual(ecartDeMigrations(DEPOT, [1_000, 3_000]), { aAppliquer: [], sautees: ["0012_signalements"] });
  });

  it("compare ce que drizzle écrit : la date du journal, rendue par la base en texte ou en nombre", () => {
    assert.deepEqual(ecartDeMigrations(DEPOT, ["1000", BigInt(2_000), 3_000]), { aAppliquer: [], sautees: [] });
  });
});
