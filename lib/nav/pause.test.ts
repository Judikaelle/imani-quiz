import assert from "node:assert/strict";
import { test } from "node:test";
import { fr } from "@/lib/i18n/fr";
import { echapPourLaPause, legendeDePause } from "./pause";

const L = fr.pause.legende;

/**
 * Échap ouvrait la pause par-dessus ce qu'il venait de refermer : le menu des
 * emotes, en royale, sur une question chronométrée ; et sous « Tes
 * signalements », un `<dialog>` natif que la pause empêchait de se refermer.
 * Audit d'accessibilité du 20 novembre 2026.
 */
test("un Échap déjà pris par une fenêtre n'ouvre pas la pause", () => {
  assert.equal(echapPourLaPause({ key: "Escape", defaultPrevented: true }, false), false);
});

test("Échap laisse une autre fenêtre ouverte se refermer elle-même", () => {
  assert.equal(echapPourLaPause({ key: "Escape", defaultPrevented: false }, true), false);
});

test("Échap, seul à l'écran, ouvre ou referme la pause ; les autres touches non", () => {
  assert.equal(echapPourLaPause({ key: "Escape", defaultPrevented: false }, false), true);
  assert.equal(echapPourLaPause({ key: "Enter", defaultPrevented: false }, false), false);
});

/**
 * Le menu de pause ouvert au salon disait « Le chrono continue de tourner » :
 * rien ne tourne avant le lancement.
 */
test("au salon, le menu de pause ne parle pas d'un chrono qui ne tourne pas", () => {
  for (const place of ["hote", "invite"] as const) {
    const legende = legendeDePause(L, true, place);
    assert.doesNotMatch(legende, /chrono/, `${place} : ${legende}`);
    assert.match(legende, /rien ne tourne/);
  }
  assert.match(legendeDePause(L, true, "hote"), /que tu la lances/);
  assert.match(legendeDePause(L, true, "invite"), /quand l'hôte la lance/);
});

test("en question, il le dit toujours ; hors partie, il dit comment refermer", () => {
  assert.match(legendeDePause(L, true, null), /chrono continue de tourner/);
  assert.match(legendeDePause(L, false, null), /Start ou Échap/);
});

/**
 * À l'Entraînement, la pause arrête le chrono : le menu ne peut plus dire
 * qu'il tourne (audit d'accessibilité du 20 novembre 2026).
 */
test("quand l'écran arrête son chrono, le menu le dit", () => {
  const legende = legendeDePause(L, true, null, true);
  assert.doesNotMatch(legende, /continue de tourner/, legende);
  assert.match(legende, /chrono est arrêté/);
  // Au salon, rien ne tourne de toute façon : la phrase du salon l'emporte.
  assert.match(legendeDePause(L, true, "hote", true), /rien ne tourne/);
});
