import assert from "node:assert/strict";
import test from "node:test";
import {
  DUREE_DE_EMOTE_MS,
  EMOTES,
  PHRASES,
  REACTIONS,
  emoteBoucle,
  emoteParTexte,
  emoteVive,
  estUnEmoji,
  reactionDeTouche,
} from "@/lib/figure/emotes";

test("une emote n'est vive que datée et plus jeune que sa durée", () => {
  const t = 1_000_000;
  assert.equal(emoteVive({ emote: "🎉", emoteAtMs: t }, t), "🎉");
  assert.equal(emoteVive({ emote: "🎉", emoteAtMs: t }, t + DUREE_DE_EMOTE_MS - 1), "🎉");
  assert.equal(emoteVive({ emote: "🎉", emoteAtMs: t }, t + DUREE_DE_EMOTE_MS), null);
  // Sans date, on ne sait pas son âge : elle ne s'affiche pas (plus de figure coincée).
  assert.equal(emoteVive({ emote: "🎉", emoteAtMs: null }, t), null);
  assert.equal(emoteVive({ emote: null, emoteAtMs: t }, t), null);
});

test("le catalogue du labo : dix réactions, des phrases, des textes uniques", () => {
  assert.equal(REACTIONS.length, 10, "une par touche, 1 à 0");
  assert.ok(PHRASES.length > 0);
  assert.equal(new Set(EMOTES.map((e) => e.texte)).size, EMOTES.length);
  for (const e of EMOTES) {
    assert.match(e.boucle, /^emote-[a-z]+$/);
    assert.equal(emoteBoucle(e.texte), e.boucle);
  }
  assert.equal(emoteParTexte("💪"), null, "pas de bras qui flexe");
  assert.equal(emoteBoucle("🦄"), "");
});

test("les touches 1 à 9 puis 0 donnent les dix réactions dans l'ordre", () => {
  assert.equal(reactionDeTouche("1")?.texte, REACTIONS[0].texte);
  assert.equal(reactionDeTouche("9")?.texte, REACTIONS[8].texte);
  assert.equal(reactionDeTouche("0")?.texte, REACTIONS[9].texte);
  assert.equal(reactionDeTouche("e"), null);
  assert.equal(reactionDeTouche("10"), null);
});

test("seule une réaction emoji est montrée en grand ; GG et les phrases sont du texte", () => {
  assert.equal(estUnEmoji("🎉"), true);
  assert.equal(estUnEmoji("GG"), false);
  assert.equal(estUnEmoji("Bravo !"), false);
});

test("chaque emote du menu a son son", async () => {
  // Le module de sons ne touche au navigateur qu'au moment de sonner : l'importer ici est sans danger.
  const { aUnSon } = await import("@/lib/figure/sons-d-emotes");
  const muettes = EMOTES.filter((e) => !aUnSon(e.texte)).map((e) => e.texte);
  assert.deepEqual(muettes, [], "ces emotes partent sans un bruit");
});
