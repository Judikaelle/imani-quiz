import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { DrizzleDb } from "@/lib/db/client";
import { duelSession, partie, partieJoueur, soloSession } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { lotHorsPartie, pickDuelQuestions } from "./question-pool";

let db: DrizzleDb;
let cleanup: () => void;

/** Dix questions, c'est le plus petit pool où la fenêtre de non-répétition a un choix à faire. */
const THEME = "cg-cailloux";
/** Un second thème, pour la fenêtre personnelle : les parties des autres tests n'y touchent pas. */
const GALETS = "cg-galets";

before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([
    { slug: THEME, name: "Cailloux", questions: 10 },
    { slug: GALETS, name: "Galets", questions: 10 },
    { slug: "cg-montagne", name: "Montagne", questions: 200 },
    { slug: "cg-mare", name: "Mare", questions: 20 },
    { slug: "cg-goutte", name: "Goutte", questions: 1 },
  ]);
});

after(() => cleanup());

const idsDuTheme = Array.from({ length: 10 }, (_, i) => `${THEME}-q${i}`);

/** Ceux qui jouent les tirages de ces tests : la fenêtre est la leur. */
const TABLE = ["pierre", "tony"];

/** Une partie à plusieurs déjà jouée, l'hôte assis avec `autres`. */
async function poserPartie(hostUsername: string, questionIds: string[], createdAt: Date, autres: string[] = []) {
  const p = await db
    .insert(partie)
    .values({ code: `p${Math.random().toString(36).slice(2, 8)}`, hostUsername, questionIds, createdAt })
    .returning()
    .get();
  await db
    .insert(partieJoueur)
    .values([hostUsername, ...autres].map((username, i) => ({ partieId: p.id, username, joinedAtMs: i })))
    .run();
}

describe("la fenêtre de non-répétition", () => {
  it("ne se laisse pas vider par des parties de démonstration", async () => {
    // Les comptes de démo tirent dans leur propre pool (lib/duel/demo-questions.ts) :
    // leurs identifiants ne peuvent croiser aucune question réelle. Ils
    // occupaient pourtant les cinq places de la fenêtre, si bien que cinq
    // parties de démo d'affilée rendaient au tirage suivant les questions de
    // la partie d'avant.
    await poserPartie("pierre", idsDuTheme.slice(0, 5), new Date(1_000));
    for (let i = 0; i < 5; i++) {
      await poserPartie("pierre", ["demo-1", "demo-2", "demo-3"], new Date(2_000 + i));
    }

    // Le tirage est aléatoire : on le rejoue, faute de quoi il pourrait
    // tomber juste par chance une fois sur deux cent cinquante.
    for (let essai = 0; essai < 20; essai++) {
      const tire = await pickDuelQuestions(5, "qcm", THEME, [], "fr", TABLE);
      assert.deepEqual(
        [...tire].sort(),
        idsDuTheme.slice(5),
        `essai ${essai} : le tirage a repris des questions de la partie précédente`,
      );
    }
  });
});

describe("la fenêtre de non-répétition, partie après partie", () => {
  it("évite d'abord les questions de la dernière partie", async () => {
    // La moitié du thème vient d'être jouée, l'autre dans une partie d'avant
    // elle : le tirage doit éviter la plus récente.
    await poserPartie("tony", idsDuTheme.slice(5), new Date(10_000));
    for (let essai = 0; essai < 20; essai++) {
      const tire = await pickDuelQuestions(5, "qcm", THEME, [], "fr", TABLE);
      assert.deepEqual([...tire].sort(), idsDuTheme.slice(0, 5), `essai ${essai} : la dernière partie a été ignorée`);
    }
  });

  it("ne lit plus les duels : retirés, leur table ne bouge plus", async () => {
    // Le duel est retiré depuis le 4 octobre 2026. Sa table gardait une
    // lecture à chaque tirage ; un duel posé après toutes les parties ne
    // doit plus rien retenir.
    await db
      .insert(duelSession)
      .values({ code: "DUEL1", hostUsername: "pierre", questionIds: idsDuTheme.slice(0, 5), createdAt: new Date(15_000) })
      .run();
    for (let essai = 0; essai < 20; essai++) {
      const tire = await pickDuelQuestions(5, "qcm", THEME, [], "fr", TABLE);
      assert.deepEqual([...tire].sort(), idsDuTheme.slice(0, 5), `essai ${essai} : le duel a encore compté`);
    }
  });

  it("exclut d'abord ce qu'on lui demande d'exclure — les manches précédentes du même Playoffs", async () => {
    // La dernière partie a joué la moitié basse : la fenêtre, seule, tirerait la
    // moitié haute. Mais les manches précédentes du match ont joué cette
    // moitié haute. Le match l'emporte : une question revue d'une manche à
    // l'autre se remarque bien plus qu'entre deux soirées.
    await poserPartie("pierre", idsDuTheme.slice(0, 5), new Date(20_000));
    for (let essai = 0; essai < 20; essai++) {
      const tire = await pickDuelQuestions(5, "qcm", THEME, idsDuTheme.slice(5), "fr", TABLE);
      assert.deepEqual([...tire].sort(), idsDuTheme.slice(0, 5), `essai ${essai} : une question d'une manche précédente est revenue`);
    }
  });
});

describe("la fenêtre de non-répétition est personnelle", () => {
  const galets = Array.from({ length: 10 }, (_, i) => `${GALETS}-q${i}`);

  it("la partie d'un autre ne retire rien à mon tirage", async () => {
    // Commune au serveur, la fenêtre privait Camille des questions que Tony
    // venait de jouer ailleurs : vu rouge avant le 10 décembre 2026.
    await poserPartie("tony", galets.slice(0, 5), new Date(100_000));
    const vues = new Set<string>();
    for (let essai = 0; essai < 20; essai++) {
      for (const id of await pickDuelQuestions(5, "qcm", GALETS, [], "fr", ["camille"])) vues.add(id);
    }
    assert.ok(galets.slice(0, 5).some((id) => vues.has(id)), "les questions de la partie de Tony ont été évitées pour Camille");
  });

  it("ma séance d'Entraînement compte", async () => {
    // Une séance ne comptait pas : on revoyait en multijoueur ce qu'on venait
    // de jouer seul.
    await db.insert(soloSession).values({ username: "camille", questionIds: galets.slice(5), createdAt: new Date(200_000) }).run();
    for (let essai = 0; essai < 20; essai++) {
      const tire = await pickDuelQuestions(5, "qcm", GALETS, [], "fr", ["camille"]);
      assert.deepEqual([...tire].sort(), galets.slice(0, 5), `essai ${essai} : la séance de Camille a été ignorée`);
    }
  });

  it("un bot n'apporte pas les parties de toutes les tables", async () => {
    // `bot:bip` est assis partout : compter ses parties, c'était revenir à la
    // fenêtre commune.
    await poserPartie("tony", galets.slice(0, 5), new Date(300_000), ["bot:bip"]);
    for (let essai = 0; essai < 20; essai++) {
      const tire = await pickDuelQuestions(5, "qcm", GALETS, [], "fr", ["camille", "bot:bip"]);
      assert.deepEqual([...tire].sort(), galets.slice(0, 5), `essai ${essai} : la partie du bot a compté pour Camille`);
    }
  });
});

describe("le lot qui rallonge une partie en cours", () => {
  it("ne rend jamais une question déjà posée dans cette partie", async () => {
    const lot = await lotHorsPartie(10, "qcm", THEME, idsDuTheme.slice(0, 6));
    assert.deepEqual([...lot].sort(), idsDuTheme.slice(6), "le lot a repiqué dans ce qui était déjà posé");
  });

  it("rend moins que demandé plutôt que de repiocher", async () => {
    // pickDuelQuestions retomberait ici sur le vivier entier et rendrait dix
    // identifiants, dont des rejeux. Le tampon ne peut pas se le permettre.
    const lot = await lotHorsPartie(10, "qcm", THEME, idsDuTheme.slice(0, 8));
    assert.equal(lot.length, 2);
  });

  it("rend un tableau vide quand le vivier est à sec, et c'est un résultat", async () => {
    assert.deepEqual(await lotHorsPartie(10, "qcm", THEME, idsDuTheme), []);
  });

  it("ne consulte pas la fenêtre de non-répétition", async () => {
    // « Lever la fenêtre », c'est ne pas la regarder : les survivants ont vu
    // ces questions dans une partie PRÉCÉDENTE, il y a une heure, et une
    // partie qui ne s'arrête jamais est pire qu'une question revue.
    await poserPartie("pierre", idsDuTheme.slice(0, 5), new Date(9_000));
    const lot = await lotHorsPartie(5, "qcm", THEME, idsDuTheme.slice(5));
    assert.deepEqual([...lot].sort(), idsDuTheme.slice(0, 5), "le lot a évité les questions d'une partie récente");
  });

  it("reste dans le pool de démonstration quand la partie en vient", async () => {
    // Un compte de démo joue sur son propre lot, jamais sur le contenu : un
    // rallongement qui irait chercher du vrai contenu au milieu d'une partie
    // de démonstration lui donnerait des questions qu'elle ne sait pas servir.
    const lot = await lotHorsPartie(3, "qcm", null, ["demo-1", "demo-2"]);
    assert.equal(lot.length, 3);
    assert.ok(
      lot.every((id) => id.startsWith("demo-")),
      `le lot est sorti du pool de démonstration : ${lot.join(", ")}`,
    );
    assert.ok(!lot.includes("demo-1") && !lot.includes("demo-2"));
  });
});

describe("plusieurs matières choisies", () => {
  const parMatiere = (ids: string[], slugs: string[]) => slugs.map((s) => ids.filter((id) => id.startsWith(`${s}-q`)).length);

  it("ont la même part, à une question près, quelle que soit leur taille", async () => {
    const slugs = ["cg-montagne", "cg-mare", GALETS];
    for (let essai = 0; essai < 20; essai++) {
      const parts = parMatiere(await pickDuelQuestions(10, "qcm", slugs.join(","), [], "fr"), slugs);
      assert.deepEqual([...parts].sort(), [3, 3, 4], `essai ${essai} : ${parts}`);
      const lot = parMatiere(await lotHorsPartie(9, "qcm", slugs.join(","), []), slugs);
      assert.deepEqual(lot, [3, 3, 3], `le lot d'une royale : ${lot}`);
    }
  });

  it("laissent leur part aux autres quand elles sont à sec, sans doublon", async () => {
    const slugs = ["cg-montagne", "cg-goutte"];
    const ids = await pickDuelQuestions(10, "qcm", slugs.join(","), [], "fr");
    assert.equal(new Set(ids).size, 10);
    assert.deepEqual(parMatiere(ids, slugs), [9, 1]);
  });
});
