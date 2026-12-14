import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { useTestDb } from "@/lib/test-support/db";
import { creerPartie, lancerPartie, reglerLesBots } from "@/lib/multi/salle";
import { creerSeance } from "@/lib/solo/queries";
import { chargerLesJoueurs, lirePseudos, pseudosDInvites } from "./joueurs";

const j = (jour: number) => new Date(Date.UTC(2026, 11, jour));

describe("les pseudos des invités", () => {
  it("regroupe les identités d'un même pseudo, garde sa première date, et met les plus récents en tête", () => {
    const p = pseudosDInvites([
      { username: "demo:Léa|aaa111", vu: j(10) },
      { username: "demo:Noé|bbb222", vu: j(12) },
      { username: "demo:Léa|ccc333", vu: j(8) },
      { username: "pierre", vu: j(13) },
      { username: "bot:bip:1", vu: j(13) },
    ]);
    assert.deepEqual(
      p.map((x) => [x.pseudo, x.premiereFois.getUTCDate(), x.identites]),
      [
        ["Noé", 12, 1],
        ["Léa", 8, 2],
      ],
    );
  });

  it("s'arrête à la limite", () => {
    const lignes = Array.from({ length: 5 }, (_, k) => ({ username: `demo:P${k}|x${k}`, vu: j(k + 1) }));
    assert.deepEqual(
      pseudosDInvites(lignes, 2).map((x) => x.pseudo),
      ["P4", "P3"],
    );
  });
});

describe("l'onglet Joueurs", () => {
  let cleanup: () => void;
  before(async () => {
    ({ cleanup } = await useTestDb());
  });
  after(() => cleanup());

  it("lit les parties, les séances, les salons ouverts et les pseudos", async () => {
    const hote = "demo:Lea|jou001";
    const { id } = await creerPartie(hote, { count: 5 });
    await reglerLesBots(id, hote, 2);
    await lancerPartie(id, hote);
    await creerSeance("demo:Noe|jou002", { count: 5, theme: null });
    await creerPartie("demo:Sam|jou003", { count: 5 });

    const { parties, salons, pseudos } = await chargerLesJoueurs();
    assert.deepEqual(parties.map((p) => p.mode).sort(), ["Entraînement", "Multijoueur"]);
    const multi = parties.find((p) => p.mode === "Multijoueur")!;
    assert.ok(multi.joueurs.includes(hote), JSON.stringify(multi));
    assert.equal(multi.joueurs.length, 3);
    assert.equal(salons.length, 1);
    assert.deepEqual(salons[0].joueurs, ["demo:Sam|jou003"]);
    // Un salon qui attend montre déjà son pseudo aux autres : il compte.
    assert.deepEqual(pseudos.map((p) => p.pseudo).sort(), ["Lea", "Noe", "Sam"]);
    assert.deepEqual(pseudos.map((p) => p.parties), [1, 1, 1]);
    // Le tableau de bord ne lit que les dernières 24 heures.
    assert.equal((await lirePseudos(86_400, new Date(Date.now() + 2 * 86_400_000))).length, 0);
    assert.equal((await lirePseudos(86_400)).length, 3);
  });
});
