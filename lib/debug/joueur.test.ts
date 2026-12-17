import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { sql } from "drizzle-orm";
import { getDuelDb } from "@/lib/duel/db";
import { creerPartie, lancerPartie, reglerLesBots } from "@/lib/multi/salle";
import { creerSeance } from "@/lib/solo/queries";
import { useTestDb } from "@/lib/test-support/db";
import { chargerLeJoueur, pseudoDemande } from "./joueur";

describe("le pseudo d'une fiche", () => {
  it("refuse ce qui ne peut pas être un pseudo", () => {
    assert.equal(pseudoDemande(" Léa "), "Léa");
    for (const x of [undefined, "", "  ", "a|b", "x".repeat(81), ["Léa"]]) assert.equal(pseudoDemande(x), null, JSON.stringify(x));
  });
});

describe("la fiche d'un joueur", () => {
  let cleanup: () => void;
  before(async () => {
    ({ cleanup } = await useTestDb());
  });
  after(() => cleanup());

  it("réunit les identités d'un pseudo, ses parties, ses signalements et ses retours — et rien d'un voisin", async () => {
    const lea1 = "demo:Léa|fic001";
    const lea2 = "demo:Léa|fic002";
    const { id } = await creerPartie(lea1, { count: 5 });
    await reglerLesBots(id, lea1, 2);
    await lancerPartie(id, lea1);
    await creerSeance(lea2, { count: 5, theme: null });
    // Des voisins : un pseudo qui commence pareil, et un pseudo qui contient un joker de LIKE.
    await creerSeance("demo:Léane|fic003", { count: 5, theme: null });
    await creerSeance("demo:L_a|fic004", { count: 5, theme: null });
    const db = getDuelDb();
    await db.run(sql`insert into question_signalement (username, question_id, mode, partie_id, raison) values (${lea2}, 'cg-x', 'solo', 's', 'faux')`);
    await db.run(sql`insert into retour_joueur (pseudo, message) values ('Léa', 'Super jeu')`);
    await db.run(sql`insert into retour_joueur (pseudo, message) values ('Léane', 'Autre')`);

    const f = await chargerLeJoueur("Léa");
    assert.equal(f.invite, true);
    assert.deepEqual(f.identites.map((i) => i.username).sort(), [lea1, lea2]);
    assert.deepEqual(f.parties.map((p) => [p.mode, p.etat, p.humains, p.bots]).sort(), [
      ["Entraînement", "en cours", 1, 0],
      ["Multijoueur", "en cours", 1, 2],
    ]);
    assert.deepEqual(
      f.signalements.map((s) => [s.questionId, s.raison, s.enonce]),
      [["cg-x", "faux", null]],
    );
    assert.deepEqual(
      f.retours.map((r) => r.message),
      ["Super jeu"],
    );

    assert.deepEqual(
      (await chargerLeJoueur("L_a")).identites.map((i) => i.username),
      ["demo:L_a|fic004"],
    );
  });

  it("retrouve un compte nommé par son nom affiché", async () => {
    await getDuelDb().run(sql`insert into solo_session (id, username, question_ids) values ('fic-pierre', 'pierre', '[]')`);
    const f = await chargerLeJoueur("Pierre");
    assert.deepEqual(
      f.identites.map((i) => i.username),
      ["pierre"],
    );
    assert.equal(f.invite, false);
  });
});
