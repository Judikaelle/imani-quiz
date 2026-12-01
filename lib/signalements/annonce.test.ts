import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ASTUCE_MS } from "@/lib/multi/trappe";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { annonceDe, cleDAnnonce, DUREE_MS } from "@/lib/signalements/annonce";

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

  it("se dit dans la langue du dictionnaire, avec la même promesse", () => {
    const en = dictionnaire("en");
    assert.match(annonceDe("pose", "partie", en), /reported/i);
    assert.match(annonceDe("pose", "partie", en), /end of the game/i);
    assert.doesNotMatch(annonceDe("pose", "recap", en), /end of the game/i);
    assert.match(annonceDe("retire", "recap", en), /withdrawn/i);
    assert.equal(cleDAnnonce("retire", "recap"), "retire");
    assert.equal(cleDAnnonce("pose", "recap"), "recap");
  });

  it("part avant la question suivante", () => {
    // Une question dure dix secondes : une annonce qui déborde accompagne la
    // suivante et se lit comme si elle la concernait.
    assert.ok(DUREE_MS < 10_000);
  });

  it("laisse le temps de remarquer avant de lire", () => {
    // Deux secondes et demie ont été jugées trop courtes à l'usage : l'annonce
    // paraît en haut pendant qu'on lit une question au milieu de l'écran.
    // Le repère est ASTUCE_MS, le temps que le jeu donne déjà pour lire une
    // phrase qu'on n'attendait pas.
    assert.equal(DUREE_MS, ASTUCE_MS);
  });
});
