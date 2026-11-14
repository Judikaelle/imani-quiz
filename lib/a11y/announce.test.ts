import assert from "node:assert/strict";
import test from "node:test";
import { SEUILS, texteDuChrono, timeAnnouncement } from "./announce";

test("le chrono ne parle qu'aux seuils", () => {
  // Annoncer chaque seconde couvrirait la lecture de la question : c'est le
  // silence entre les seuils qui rend les seuils utiles.
  for (const saignee of [true, false]) {
    for (const s of [30, 25, 15, 11, 9, 7, 6, 4, 3, 2, 1]) {
      assert.equal(timeAnnouncement(s, { saignee }), null, `${s} s`);
    }
    for (const seuil of SEUILS) {
      assert.equal(timeAnnouncement(seuil, { saignee }), `${seuil} secondes.`);
    }
  }
});

test("sans saignée, la fin du temps ferme la question, et se dit ainsi", () => {
  // La Battle Royale : à zéro, la question est finie pour de bon.
  assert.equal(timeAnnouncement(0, { saignee: false }), "Temps écoulé.");
  // Le chrono peut passer sous zéro entre deux relevés : le texte ne change
  // pas, donc la région vivante ne réannonce rien.
  assert.equal(timeAnnouncement(-3, { saignee: false }), "Temps écoulé.");
});

test("avec la saignée, la fin du temps ne laisse pas croire la question fermée", () => {
  // Le défaut relevé par trois dimensions de l'audit du 14 novembre 2026 :
  // à zéro, le lecteur d'écran disait « Temps écoulé. » et se taisait. La
  // question restait pourtant ouverte, et un prélèvement tombait toutes les
  // trois secondes. Qui joue à l'oreille croyait avoir fini, et perdait des
  // points sans le savoir.
  const texte = timeAnnouncement(0, { saignee: true });
  assert.ok(texte, "la fin du temps doit se dire");
  assert.match(texte, /ouverte/, "dire que la question reste ouverte");
  assert.match(texte, /points/, "dire ce que ça coûte");
  assert.notEqual(texte, "Temps écoulé.");
});

test("avec la saignée, elle se dit une seule fois", () => {
  // Une région vivante ne réannonce que ce qui change : le même texte sous
  // zéro, c'est le silence pendant toute la saignée, plutôt qu'un décompte
  // qui couvrirait les propositions qu'on est en train d'écouter.
  assert.equal(timeAnnouncement(-3, { saignee: true }), timeAnnouncement(0, { saignee: true }));
  assert.equal(timeAnnouncement(-40, { saignee: true }), timeAnnouncement(0, { saignee: true }));
});

test("la barre de temps dit l'état, pas seulement un nombre", () => {
  const ouverte = { saignee: true, engage: false };
  assert.equal(texteDuChrono(7, ouverte), "7 secondes");
  assert.equal(texteDuChrono(1, ouverte), "1 seconde");
});

test("pendant la saignée, la barre ne dit pas « 0 seconde »", () => {
  // Elle le disait sur une question toujours ouverte : le malentendu de
  // « Temps écoulé. », par le second canal.
  const texte = texteDuChrono(0, { saignee: true, engage: false });
  assert.doesNotMatch(texte, /0 seconde/);
  assert.match(texte, /ouverte/);
});

test("sans saignée, zéro ferme la question, et la barre le dit", () => {
  assert.equal(texteDuChrono(0, { saignee: false, engage: false }), "Temps écoulé");
});

test("une fois la réponse engagée, la barre cesse de décompter", () => {
  // Figée à l'écran, elle continuait à l'oreille : « 3 secondes » sur une
  // réponse déjà donnée.
  for (const s of [9, 3, 0, -4]) {
    assert.equal(texteDuChrono(s, { saignee: true, engage: true }), "Réponse engagée");
  }
});
