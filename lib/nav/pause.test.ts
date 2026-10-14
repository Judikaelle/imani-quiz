import assert from "node:assert/strict";
import { test } from "node:test";
import { legendeDePause } from "./pause";

/**
 * Le menu de pause ouvert au salon disait « Le chrono continue de tourner » :
 * rien ne tourne avant le lancement.
 */
test("au salon, le menu de pause ne parle pas d'un chrono qui ne tourne pas", () => {
  for (const place of ["hote", "invite"] as const) {
    const legende = legendeDePause(true, place);
    assert.doesNotMatch(legende, /chrono/, `${place} : ${legende}`);
    assert.match(legende, /rien ne tourne/);
  }
  assert.match(legendeDePause(true, "hote"), /que tu la lances/);
  assert.match(legendeDePause(true, "invite"), /quand l'hôte la lance/);
});

test("en question, il le dit toujours ; hors partie, il dit comment refermer", () => {
  assert.match(legendeDePause(true, null), /chrono continue de tourner/);
  assert.match(legendeDePause(false, null), /Start ou Échap/);
});
