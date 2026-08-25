import assert from "node:assert/strict";
import test from "node:test";
import { amplitudeFor, readMaster, toAmplitude, writeMaster } from "./audio";

/**
 * Un localStorage de fortune. L'import est hissé au-dessus, mais `lib/audio`
 * ne touche à `window` qu'au premier appel — poser le double ici suffit, et
 * la valeur est ensuite gardée en cache.
 */
const store = new Map<string, string>();
(globalThis as { window?: unknown }).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  },
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
};


test("readMaster : sans réglage enregistré, le son est à fond", () => {
  // `Number(null)` vaut 0 : prendre l'absence pour un choix rendait le jeu
  // muet au premier lancement, sans qu'aucun curseur ne l'explique.
  assert.equal(readMaster(), 1);
});

test("writeMaster : zéro est un choix, et il est relu tel quel", () => {
  writeMaster(0);
  assert.equal(readMaster(), 0);
  assert.equal(store.get("duel-master-volume"), "0");
});

test("writeMaster : les valeurs hors bornes sont ramenées dans l'intervalle", () => {
  writeMaster(2);
  assert.equal(readMaster(), 1);
  writeMaster(-1);
  assert.equal(readMaster(), 0);
});

test("amplitudeFor : le volume principal multiplie le dosage de la piste", () => {
  writeMaster(1);
  assert.equal(amplitudeFor(0.5), toAmplitude(0.5));
  writeMaster(0.5);
  assert.ok(Math.abs(amplitudeFor(0.5) - toAmplitude(0.5) ** 2) < 1e-12);
  // Le silence l'emporte sur tout le reste : c'est ce qu'on attend d'un
  // volume principal coupé, quel que soit le réglage de la musique.
  writeMaster(0);
  assert.equal(amplitudeFor(1), 0);
});
