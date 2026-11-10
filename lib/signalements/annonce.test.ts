import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { annonceDe, DUREE_MS } from "@/lib/signalements/annonce";

describe("l'annonce d'un signalement", () => {
  it("dit où la raison se donnera, et pas seulement que c'est pris", () => {
    // Les deux doutes du moment : est-ce parti, et qu'est-ce qui se passe
    // ensuite. Une annonce qui ne répond qu'au premier laisse chercher.
    const texte = annonceDe("pose");
    assert.match(texte, /signalée/i);
    assert.match(texte, /fin de la partie/i);
  });

  it("ne renvoie pas à la fin de la partie quand on y est déjà", () => {
    // Le récapitulatif porte lui aussi un drapeau par question : promettre
    // « à la fin de la partie » y envoie chercher un écran qu'on a sous les
    // yeux.
    const texte = annonceDe("pose", "recap");
    assert.match(texte, /signalée/i);
    assert.doesNotMatch(texte, /fin de la partie/i);
    assert.match(texte, /fenêtre/i);
  });

  it("ne promet rien quand on retire le drapeau, d'où qu'on le retire", () => {
    for (const ou of ["partie", "recap"] as const) {
      const texte = annonceDe("retire", ou);
      assert.match(texte, /retiré/i);
      assert.doesNotMatch(texte, /pourquoi/i);
    }
  });

  it("accorde au féminin avec la question, jamais avec qui joue", () => {
    // « Tu es signalé » accorderait au masculin et ferait tomber
    // lib/a11y/inclusive.test.ts — c'est la question qui est signalée.
    assert.doesNotMatch(annonceDe("pose"), /\btu es\b/i);
  });

  it("part avant la question suivante", () => {
    // Une question dure dix secondes : une annonce qui déborde accompagne la
    // suivante et se lit comme si elle la concernait.
    assert.ok(DUREE_MS < 10_000);
    assert.ok(DUREE_MS >= 2000);
  });
});
