import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CONFIDENCE_BONUS_CORRECT, CONFIDENCE_BONUS_WRONG, DUEL_POINTS_BASE, saigneePour } from "@/lib/duel/scoring";
import { CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import {
  CLE_TUTO_VU,
  PARCOURS,
  SCENE_D_OUVERTURE,
  SCENES_DU_TUTO,
  baremeDuTuto,
  doitSOuvrirSeul,
  etapeDe,
  libelleDeSuivant,
  scenePrecedente,
  sceneSuivante,
} from "./parcours";

/** Un stockage de navigateur réduit à ce que le tuto lit. */
const stockage = (valeurs: Record<string, string> = {}) => ({ getItem: (cle: string) => valeurs[cle] ?? null });

describe("le tuto qui s'ouvre seul", () => {
  it("s'ouvre pour qui ne l'a jamais vu", () => {
    assert.equal(doitSOuvrirSeul(stockage()), true);
  });

  it("ne revient pas une fois vu", () => {
    assert.equal(doitSOuvrirSeul(stockage({ [CLE_TUTO_VU]: "1" })), false);
  });

  it("s'abstient quand le navigateur refuse le stockage — sinon il reviendrait à chaque salon", () => {
    assert.equal(doitSOuvrirSeul(null), false);
    const refuse = {
      getItem: () => {
        throw new Error("SecurityError");
      },
    };
    assert.equal(doitSOuvrirSeul(refuse), false);
  });
});

describe("l'ordre du tuto", () => {
  it("s'ouvre sur le principe, seul", () => {
    assert.equal(SCENE_D_OUVERTURE, "principe");
    assert.equal(SCENES_DU_TUTO[0].id, SCENE_D_OUVERTURE);
    assert.deepEqual(
      PARCOURS[0].scenes.map((s) => s.id),
      ["principe"],
    );
  });

  it("n'a pas deux scènes du même nom", () => {
    const ids = SCENES_DU_TUTO.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("propose, après le principe seulement, de comprendre les points", () => {
    assert.equal(sceneSuivante("principe"), "repondre");
    assert.equal(libelleDeSuivant("principe"), "Comprendre les points ›");
  });

  it("va tout droit, sans onglets : les points, puis les bonus", () => {
    assert.equal(sceneSuivante("repondre"), "confiance");
    assert.equal(sceneSuivante("resume"), "choisir");
    assert.equal(libelleDeSuivant("resume"), "Les bonus ›");
    assert.equal(libelleDeSuivant("series"), "Suivant ›");
    assert.equal(scenePrecedente("repondre"), "principe");
    assert.equal(scenePrecedente("principe"), null);
  });

  it("se referme au bout", () => {
    assert.equal(sceneSuivante("addition"), null);
    assert.equal(libelleDeSuivant("addition"), "J'ai compris");
  });

  it("dit où l'on en est dans le détail, pas au principe", () => {
    assert.equal(etapeDe("principe"), null);
    assert.equal(etapeDe("repondre"), `1/${SCENES_DU_TUTO.length - 1}`);
    assert.equal(etapeDe("addition"), `${SCENES_DU_TUTO.length - 1}/${SCENES_DU_TUTO.length - 1}`);
  });
});

describe("le barème du tuto", () => {
  const B = baremeDuTuto();

  it("se lit dans le barème du jeu, pas à la main", () => {
    assert.equal(B.base, DUEL_POINTS_BASE);
    assert.deepEqual(
      B.niveaux.map((n) => [n.emoji, n.juste, n.faux]),
      CONFIDENCE_OPTIONS.map((o) => [o.emoji, CONFIDENCE_BONUS_CORRECT[o.value], CONFIDENCE_BONUS_WRONG[o.value]]),
    );
    for (const s of [0, 3, 9, 18, 27]) assert.equal(B.saignee(s), saigneePour(s * 1000));
  });

  it("garde « les yeux fermés » en dernier : c'est le niveau que les scènes font chuter", () => {
    const dernier = B.niveaux[B.niveaux.length - 1];
    assert.equal(dernier.faux, Math.min(...B.niveaux.map((n) => n.faux)));
    assert.equal(B.base + dernier.faux, 0, "faux les yeux fermés, toute la base y passe — c'est ce que dit le guide");
  });
});
