import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { titleFor } from "@/components/quiz/reveal/headline";
import { cleDeDecollement } from "./decollement";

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
