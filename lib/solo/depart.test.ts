import assert from "node:assert/strict";
import { test } from "node:test";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { departDeSeance } from "./depart";

/**
 * La confirmation de départ d'une séance disait « elle continue sans toi » —
 * la phrase des parties à plusieurs. Ici personne ne continue : la séance
 * attend, et seule la question en cours peut se perdre.
 */
test("quitter une séance dit qu'elle reste à reprendre, et non qu'elle continue", () => {
  for (const enQuestion of [true, false]) {
    const texte = departDeSeance(enQuestion);
    assert.match(texte, /reprendras depuis l'Entraînement/);
    assert.doesNotMatch(texte, /continue sans toi/);
  }
});

test("seule une question en cours se perd", () => {
  assert.match(departDeSeance(true), /question en cours comptera sans réponse/);
  assert.doesNotMatch(departDeSeance(false), /sans réponse/);
});

test("se dit en anglais avec le dictionnaire anglais, et dit la même chose", () => {
  const en = dictionnaire("en");
  assert.match(departDeSeance(true, en), /resume it from Practice/);
  assert.match(departDeSeance(true, en), /current question will count as unanswered/);
  assert.doesNotMatch(departDeSeance(false, en), /unanswered/);
  assert.doesNotMatch(departDeSeance(true, en), /Entraînement|séance/);
});
