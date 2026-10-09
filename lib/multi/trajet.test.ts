import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { entreeDuClic, estEntreeDeSaisie, MAX_PAS_DE_TRAJET, trajetDeSort } from "./trajet";

describe("entreeDuClic — d'où vient le clic qui choisit une proposition", () => {
  it("un clic de souris, compté par le navigateur", () => {
    assert.equal(entreeDuClic({ isTrusted: true, detail: 1, pointerType: "mouse" }), "souris");
  });

  it("un doigt ou un stylet", () => {
    assert.equal(entreeDuClic({ isTrusted: true, detail: 1, pointerType: "touch" }), "tactile");
    assert.equal(entreeDuClic({ isTrusted: true, detail: 1, pointerType: "pen" }), "tactile");
  });

  it("Entrée ou Espace sur le bouton : un clic sans compte de clics", () => {
    assert.equal(entreeDuClic({ isTrusted: true, detail: 0, pointerType: "" }), "clavier");
    assert.equal(entreeDuClic({ isTrusted: true, detail: 0 }), "clavier");
  });

  it("le Ⓐ de la manette : un clic posé par le code, que le navigateur ne signe pas", () => {
    assert.equal(entreeDuClic({ isTrusted: false, detail: 0 }), "manette");
  });

  it("un navigateur qui ne dit pas le pointeur : la souris, faute de mieux", () => {
    assert.equal(entreeDuClic({ isTrusted: true, detail: 1 }), "souris");
  });
});

describe("estEntreeDeSaisie — ce que le serveur accepte d'écrire", () => {
  it("les quatre entrées, et rien d'autre", () => {
    for (const e of ["souris", "tactile", "clavier", "manette"]) assert.equal(estEntreeDeSaisie(e), true, e);
    for (const e of ["", "Souris", "joystick", null, undefined, 3, {}]) assert.equal(estEntreeDeSaisie(e), false, String(e));
  });
});

describe("trajetDeSort — le trajet d'une réponse, tel que la scène le rejoue", () => {
  it("un trajet enregistré, rangé par instant", () => {
    const lu = trajetDeSort(
      [
        { choix: "B", ms: 4_200, entree: "souris" },
        { choix: "A", ms: 1_500, entree: "souris" },
      ],
      { choix: "B", ms: 4_200 },
    );
    assert.deepEqual(lu, [
      { choix: "A", ms: 1_500, entree: "souris" },
      { choix: "B", ms: 4_200, entree: "souris" },
    ]);
  });

  it("sans trajet — une réponse d'avant la colonne, ou celle d'un bot — un seul pas, sur la réponse retenue", () => {
    assert.deepEqual(trajetDeSort(null, { choix: "C", ms: 2_000 }), [{ choix: "C", ms: 2_000, entree: "souris" }]);
  });

  it("le silence n'a pas de trajet", () => {
    assert.deepEqual(trajetDeSort(null, null), []);
    assert.deepEqual(trajetDeSort([{ choix: "A", ms: 10, entree: "souris" }], null), []);
  });

  it("finit toujours sur la réponse retenue, même si le dernier pas écrit en diffère", () => {
    // Un pas a pu manquer : la réponse se met à jour même quand le trajet
    // est plein. La scène doit poser la figure là où le serveur l'a jugée.
    const lu = trajetDeSort([{ choix: "A", ms: 1_000, entree: "manette" }], { choix: "D", ms: 3_000 });
    assert.deepEqual(lu.at(-1), { choix: "D", ms: 3_000, entree: "manette" });
    assert.equal(lu.length, 2);
  });

  it("écarte ce qui n'est pas un pas — une ligne abîmée ne casse pas la scène", () => {
    const lu = trajetDeSort(
      [
        { choix: "A", ms: 500, entree: "souris" },
        { choix: 3, ms: 600, entree: "souris" },
        { choix: "B", ms: Number.NaN, entree: "souris" },
        { choix: "B", ms: 700, entree: "laser" },
        "B",
        null,
        { choix: "B", ms: 900, entree: "clavier" },
      ],
      { choix: "B", ms: 900 },
    );
    assert.deepEqual(lu, [
      { choix: "A", ms: 500, entree: "souris" },
      { choix: "B", ms: 900, entree: "clavier" },
    ]);
    assert.deepEqual(trajetDeSort("pas un tableau", { choix: "A", ms: 1 }), [{ choix: "A", ms: 1, entree: "souris" }]);
  });

  it("borne le nombre de pas, en gardant la fin", () => {
    const long = Array.from({ length: 30 }, (_, i) => ({ choix: i % 2 ? "A" : "B", ms: i * 100, entree: "souris" }));
    const lu = trajetDeSort(long, { choix: "A", ms: 2_900 });
    assert.equal(lu.length, MAX_PAS_DE_TRAJET);
    assert.deepEqual(lu.at(-1), { choix: "A", ms: 2_900, entree: "souris" });
  });

  it("deux clics de suite sur la même case n'en font qu'un", () => {
    const lu = trajetDeSort(
      [
        { choix: "A", ms: 500, entree: "souris" },
        { choix: "A", ms: 800, entree: "souris" },
        { choix: "B", ms: 1_200, entree: "souris" },
      ],
      { choix: "B", ms: 1_200 },
    );
    assert.deepEqual(
      lu.map((p) => p.choix),
      ["A", "B"],
    );
  });
});
