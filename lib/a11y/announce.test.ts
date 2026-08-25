import assert from "node:assert/strict";
import test from "node:test";
import { SEUILS, timeAnnouncement } from "./announce";

test("le chrono ne parle qu'aux seuils", () => {
  // Annoncer chaque seconde couvrirait la lecture de la question : c'est le
  // silence entre les seuils qui rend les seuils utiles.
  for (const s of [30, 25, 15, 11, 9, 7, 6, 4, 3, 2, 1]) {
    assert.equal(timeAnnouncement(s), null, `${s} s`);
  }
  for (const seuil of SEUILS) {
    assert.equal(timeAnnouncement(seuil), `${seuil} secondes.`);
  }
});

test("la fin du temps se dit, et une seule fois", () => {
  assert.equal(timeAnnouncement(0), "Temps écoulé.");
  // Le chrono peut passer sous zéro entre deux relevés : le texte ne change
  // pas, donc la région vivante ne réannonce rien.
  assert.equal(timeAnnouncement(-3), "Temps écoulé.");
});
