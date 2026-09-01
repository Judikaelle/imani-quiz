import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RESEAU_NORMAL, reglerReseau, reseauBrouille } from "@/lib/debug/reseau";

/** Un `window` minimal : le module ne touche que `fetch` et `setTimeout`. */
function poserFenetre(): { appels: string[] } {
  const appels: string[] = [];
  (globalThis as { window?: unknown }).window = {
    fetch: async (url: string) => {
      appels.push(url);
      return { ok: true } as unknown as Response;
    },
  };
  return { appels };
}

const fenetre = () => (globalThis as { window: { fetch: typeof fetch } }).window;

describe("le brouilleur de réseau du debug", () => {
  it("ne s'installe pas quand il n'y a rien à brouiller", () => {
    poserFenetre();
    const avant = fenetre().fetch;
    reglerReseau(RESEAU_NORMAL);
    assert.equal(fenetre().fetch, avant);
    assert.equal(reseauBrouille(), false);
  });

  it("remet la fonction d'origine au retrait — une session ne laisse rien derrière", () => {
    poserFenetre();
    const avant = fenetre().fetch;
    reglerReseau({ latenceMs: 0, perte: 0, coupe: true });
    assert.notEqual(fenetre().fetch, avant);
    reglerReseau(RESEAU_NORMAL);
    assert.equal(fenetre().fetch, avant, "la fonction d'origine doit revenir telle quelle");
  });

  it("n'empile pas deux enveloppes", () => {
    poserFenetre();
    const avant = fenetre().fetch;
    reglerReseau({ latenceMs: 50, perte: 0, coupe: false });
    reglerReseau({ latenceMs: 90, perte: 0, coupe: false });
    reglerReseau(RESEAU_NORMAL);
    assert.equal(fenetre().fetch, avant, "deux réglages successifs ne doivent pas empiler deux couches");
  });

  it("coupe ce qui va au serveur de jeu", async () => {
    poserFenetre();
    reglerReseau({ latenceMs: 0, perte: 0, coupe: true });
    await assert.rejects(() => fenetre().fetch("/api/duel/xyz"), /brouillage/);
    reglerReseau(RESEAU_NORMAL);
  });

  it("laisse passer le reste — on brouille le jeu, pas la page", async () => {
    const { appels } = poserFenetre();
    reglerReseau({ latenceMs: 0, perte: 0, coupe: true });
    await fenetre().fetch("/musiques/piste.mp3");
    assert.deepEqual(appels, ["/musiques/piste.mp3"]);
    reglerReseau(RESEAU_NORMAL);
  });

  it("retarde sans casser quand on ne demande que de la latence", async () => {
    const { appels } = poserFenetre();
    reglerReseau({ latenceMs: 10, perte: 0, coupe: false });
    const debut = Date.now();
    await fenetre().fetch("/api/duel/xyz");
    assert.ok(Date.now() - debut >= 8, "le retard doit être appliqué");
    assert.deepEqual(appels, ["/api/duel/xyz"]);
    reglerReseau(RESEAU_NORMAL);
  });
});
