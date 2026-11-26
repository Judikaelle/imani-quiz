import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { creerHorloge } from "./horloge";

/** Une horloge de test : le temps n'avance que quand on le dit. */
function temps() {
  let maintenant = 0;
  let suivant = 1;
  const prevus = new Map<number, { quand: number; fn: () => void }>();
  return {
    maintenant: () => maintenant,
    programmer: (fn: () => void, ms: number) => {
      const id = suivant++;
      prevus.set(id, { quand: maintenant + ms, fn });
      return id;
    },
    annuler: (id: unknown) => {
      prevus.delete(id as number);
    },
    avancer(ms: number) {
      const fin = maintenant + ms;
      for (;;) {
        const proche = [...prevus.entries()].filter(([, p]) => p.quand <= fin).sort((a, b) => a[1].quand - b[1].quand)[0];
        if (!proche) break;
        maintenant = proche[1].quand;
        prevus.delete(proche[0]);
        proche[1].fn();
      }
      maintenant = fin;
    },
  };
}

describe("l'horloge du tuto", () => {
  it("déclenche à l'heure", () => {
    const t = temps();
    const h = creerHorloge(t.maintenant, t.programmer, t.annuler);
    const vus: string[] = [];
    h.plus(() => vus.push("a"), 1000);
    t.avancer(999);
    assert.deepEqual(vus, []);
    t.avancer(1);
    assert.deepEqual(vus, ["a"]);
  });

  it("en pause, rien ne part — et tout repart avec le temps qu'il lui restait", () => {
    const t = temps();
    const h = creerHorloge(t.maintenant, t.programmer, t.annuler);
    const vus: string[] = [];
    h.plus(() => vus.push("a"), 1000);
    t.avancer(600);
    h.pause();
    assert.equal(h.enPause, true);
    t.avancer(10_000);
    assert.deepEqual(vus, [], "la pause a laissé filer une attente");
    h.reprendre();
    t.avancer(399);
    assert.deepEqual(vus, [], "elle est repartie de zéro, ou trop tôt");
    t.avancer(1);
    assert.deepEqual(vus, ["a"]);
  });

  it("ce qu'on programme pendant la pause attend la reprise", () => {
    const t = temps();
    const h = creerHorloge(t.maintenant, t.programmer, t.annuler);
    const vus: string[] = [];
    h.pause();
    h.plus(() => vus.push("b"), 200);
    t.avancer(5_000);
    assert.deepEqual(vus, []);
    h.reprendre();
    t.avancer(200);
    assert.deepEqual(vus, ["b"]);
  });

  it("vider oublie tout, et sort de la pause : la scène suivante joue", () => {
    const t = temps();
    const h = creerHorloge(t.maintenant, t.programmer, t.annuler);
    const vus: string[] = [];
    h.plus(() => vus.push("a"), 100);
    h.pause();
    h.vider();
    assert.equal(h.enPause, false);
    h.plus(() => vus.push("c"), 100);
    t.avancer(1_000);
    assert.deepEqual(vus, ["c"]);
  });
});
