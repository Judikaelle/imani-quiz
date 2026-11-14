import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { doitPoserLeFocus, ouEstLeFocus } from "./focus-d-entree";

describe("où est le focus", () => {
  it("le corps, le repère principal ou rien : il est perdu", () => {
    // <main> compte comme perdu : c'est là que le changement d'écran pose le
    // focus pour les lecteurs d'écran, et la manette le traite déjà ainsi.
    assert.equal(ouEstLeFocus(null), "perdu");
    assert.equal(ouEstLeFocus({ tag: "BODY" }), "perdu");
    assert.equal(ouEstLeFocus({ tag: "MAIN" }), "perdu");
  });

  it("reconnaît une proposition et une tuile de certitude", () => {
    assert.equal(ouEstLeFocus({ tag: "BUTTON", testid: "proposition" }), "proposition");
    assert.equal(ouEstLeFocus({ tag: "BUTTON", testid: "certitude" }), "certitude");
  });

  it("tout le reste est ailleurs — un choix de la personne", () => {
    assert.equal(ouEstLeFocus({ tag: "BUTTON" }), "ailleurs");
    assert.equal(ouEstLeFocus({ tag: "A", testid: "autre" }), "ailleurs");
  });
});

describe("faut-il poser le focus", () => {
  it("à l'arrivée des propositions, quand le focus est perdu", () => {
    // Le défaut fort de l'audit du 14 novembre 2026 : le bloc de la question
    // se remonte, le bouton qui avait le focus disparaît, et le focus tombe
    // sur <body>. Il fallait des Tab pour atteindre les propositions,
    // pendant que le chrono courait. La manette, elle, y allait seule.
    assert.equal(doitPoserLeFocus("propositions", "perdu"), true);
  });

  it("à l'arrivée de la certitude, quand le focus est resté sur la proposition", () => {
    // La trouvaille moyenne : le focus restait sur la proposition choisie, et
    // la certitude — qui arrête le chrono — était jusqu'à trois Tab plus
    // loin. Au clavier, ces secondes coûtaient des points.
    assert.equal(doitPoserLeFocus("certitude", "proposition"), true);
    assert.equal(doitPoserLeFocus("certitude", "perdu"), true);
  });

  it("jamais quand la personne a posé le focus ailleurs", () => {
    // Sur « Signaler », sur la barre système : c'est un choix, on ne
    // l'arrache pas.
    assert.equal(doitPoserLeFocus("propositions", "ailleurs"), false);
    assert.equal(doitPoserLeFocus("certitude", "ailleurs"), false);
  });

  it("ne déplace pas un focus déjà sur la bonne étape", () => {
    // Choisir une autre proposition ne doit pas renvoyer sur la première ;
    // passer d'une tuile de certitude à l'autre non plus.
    assert.equal(doitPoserLeFocus("propositions", "proposition"), false);
    assert.equal(doitPoserLeFocus("certitude", "certitude"), false);
  });
});
