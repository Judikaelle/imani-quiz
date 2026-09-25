import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { titleFor } from "@/components/quiz/reveal/headline";
import { apresDecollement, cleDeDecollement, empiler } from "./decollement";

describe("ce qui identifie un sticker décollé", () => {
  it("sépare deux questions dont le sticker porte le même titre", () => {
    // Le cas réel, et non un cas inventé : deux questions que personne n'a
    // trouvées donnent deux fois la même carte, au caractère près.
    const premiere = titleFor("desert", "Pierre", "Tony", false, false, 4_000, 5_000, 10, 12, 2, 3, "q2")!;
    const derniere = titleFor("desert", "Pierre", "Tony", false, false, 3_000, 9_000, 30, 28, 1, 4, "q7")!;
    assert.equal(premiere.title, derniere.title, "l'épreuve ne vaut que si les titres se confondent");

    assert.notEqual(
      cleDeDecollement("q2", premiere.title),
      cleDeDecollement("q7", derniere.title),
      "décoller la carte d'une question en efface une autre",
    );
  });

  it("reconnaît la même carte de la même question", () => {
    assert.equal(cleDeDecollement("q2", "Personne"), cleDeDecollement("q2", "Personne"));
  });
});

describe("apresDecollement — deux stickers, deux mémoires", () => {
  it("garde la carte déjà décollée quand on en décolle une autre", () => {
    // LE DÉFAUT. Sur la dernière question, l'annonce et le verdict coexistent.
    // Avec une seule case mémoire, décoller le verdict rendait son écran à
    // l'annonce, qui se redéchirait, qui rendait l'écran au verdict… sans fin.
    const annonce = cleDeDecollement("q10", "Dernière question !");
    const verdict = cleDeDecollement("q10", "Pierre l'emporte");

    const apresLaPremiere = apresDecollement(new Set(), annonce);
    const apresLesDeux = apresDecollement(apresLaPremiere, verdict);

    assert.ok(apresLesDeux.has(annonce), "la première est revenue : c'est la boucle");
    assert.ok(apresLesDeux.has(verdict));
    assert.equal(apresLesDeux.size, 2);
  });

  it("ne touche pas à l'ensemble qu'on lui donne", () => {
    // Le projecteur le tient en état React : le modifier sur place ne
    // redessinerait rien.
    const avant = new Set([cleDeDecollement("q1", "Personne")]);
    const apres = apresDecollement(avant, cleDeDecollement("q2", "Personne"));
    assert.equal(avant.size, 1);
    assert.equal(apres.size, 2);
  });

  it("décoller deux fois la même carte ne l'ajoute qu'une fois", () => {
    const cle = cleDeDecollement("q3", "La chatte");
    assert.equal(apresDecollement(apresDecollement(new Set(), cle), cle).size, 1);
  });
});

describe("empiler — la pile des stickers d'un tic à l'autre", () => {
  const carte = { id: "q3 Même mise" };

  it("ajoute une carte une seule fois, même à chaque tic", () => {
    const une = empiler([], carte, new Set());
    assert.deepEqual(empiler(une, carte, new Set()), [carte]);
  });

  it("ne remet pas une carte qu'on vient de décoller", () => {
    // Décoller la retirait de la pile ; au tic suivant, l'effet la remettait,
    // et le sticker revenait aussitôt.
    assert.deepEqual(empiler([], carte, new Set([carte.id])), []);
  });
});
