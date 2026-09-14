import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aimanter, avancerDansLaBoucle, boucleDuTemps, bornerBoucle } from "@/lib/reveal/boucle";

describe("borner une boucle", () => {
  it("remet à l'endroit une boucle tracée de droite à gauche", () => {
    assert.deepEqual(bornerBoucle({ debut: 3000, fin: 1000 }, 5000), { debut: 1000, fin: 3000 });
  });

  it("rogne ce qui dépasse du scénario", () => {
    // Le cas qui arrive tout seul : on boucle, puis on raccourcit un temps, et
    // la boucle se retrouve au-delà de la fin. Sans bornage la lecture tourne
    // hors de la scène, et l'aperçu reste figé sur la dernière image.
    assert.deepEqual(bornerBoucle({ debut: 4000, fin: 9000 }, 5000), { debut: 4000, fin: 5000 });
  });

  it("abandonne une boucle devenue trop courte pour se voir", () => {
    assert.equal(bornerBoucle({ debut: 4950, fin: 9000 }, 5000), null);
    assert.equal(bornerBoucle({ debut: 1000, fin: 1050 }, 5000), null);
  });

  it("laisse passer l'absence de boucle", () => {
    assert.equal(bornerBoucle(null, 5000), null);
  });
});

describe("avancer dans la lecture", () => {
  it("sans boucle, s'arrête à la fin", () => {
    assert.deepEqual(avancerDansLaBoucle(4900, 200, 5000, null), { t: 5000, continue: false });
    assert.deepEqual(avancerDansLaBoucle(1000, 200, 5000, null), { t: 1200, continue: true });
  });

  it("avec boucle, revient à son début au lieu de s'arrêter", () => {
    const b = { debut: 1000, fin: 2000 };
    assert.deepEqual(avancerDansLaBoucle(1900, 200, 5000, b), { t: 1000, continue: true });
    assert.deepEqual(avancerDansLaBoucle(1000, 200, 5000, b), { t: 1200, continue: true });
  });

  it("rattrape un curseur laissé hors de la boucle", () => {
    // On marque un passage pendant que la scène tourne : le curseur est alors
    // n'importe où. Le laisser courir jusqu'au bout donnerait dix secondes
    // d'attente avant la première répétition, et ferait croire que le bouton
    // n'a rien fait.
    const b = { debut: 3000, fin: 4000 };
    assert.deepEqual(avancerDansLaBoucle(500, 16, 9000, b), { t: 3000, continue: true });
  });

  it("boucle même quand un seul pas franchit tout l'intervalle", () => {
    // Une boucle plus courte qu'une image d'animation ne doit pas s'emballer
    // au-delà de sa fin.
    const b = { debut: 1000, fin: 1100 };
    assert.deepEqual(avancerDansLaBoucle(1050, 500, 9000, b), { t: 1000, continue: true });
  });
});

describe("boucler le temps qu'on désigne", () => {
  const bornes = [0, 1200, 3000, 6000];

  it("rend le temps qui contient l'instant", () => {
    assert.deepEqual(boucleDuTemps(bornes, 6000, 0), { debut: 0, fin: 1200 });
    assert.deepEqual(boucleDuTemps(bornes, 6000, 1200), { debut: 1200, fin: 3000 });
    assert.deepEqual(boucleDuTemps(bornes, 6000, 2999), { debut: 1200, fin: 3000 });
  });

  it("rend le dernier temps quand on lâche le curseur au bout", () => {
    assert.deepEqual(boucleDuTemps(bornes, 6000, 6000), { debut: 3000, fin: 6000 });
  });
});

describe("l'aimant des bords de temps", () => {
  const bornes = [0, 1200, 3000, 6000];

  it("colle au bord quand le geste passe près", () => {
    assert.equal(aimanter(1180, bornes, 100), 1200);
    assert.equal(aimanter(3040, bornes, 100), 3000);
  });

  it("lâche quand on vise franchement au milieu", () => {
    assert.equal(aimanter(2000, bornes, 100), 2000);
  });

  it("choisit le bord le plus proche quand deux sont à portée", () => {
    assert.equal(aimanter(610, [0, 600, 620], 100), 620);
  });
});
