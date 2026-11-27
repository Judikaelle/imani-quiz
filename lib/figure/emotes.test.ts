import assert from "node:assert/strict";
import test from "node:test";
import {
  DUREE_DE_EMOTE_MS,
  ECART_ENTRE_EMOTES_MS,
  EMOTES,
  PHRASES,
  REACTIONS,
  emoteAMontrer,
  emoteBoucle,
  emoteParTexte,
  emoteVive,
  estUnEmoji,
  peutEmettre,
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

test("masquer les emotes des autres cache les leurs, jamais la mienne", () => {
  // Réglage éteint : tout le monde se voit, comme avant.
  assert.equal(emoteAMontrer("🎉", "lea", "moi", false), "🎉");
  assert.equal(emoteAMontrer("🎉", "moi", "moi", false), "🎉");
  // Réglage allumé : l'emote d'une autre personne disparaît…
  assert.equal(emoteAMontrer("😂", "lea", "moi", true), null);
  // … la mienne reste, puisque je l'ai envoyée.
  assert.equal(emoteAMontrer("😂", "moi", "moi", true), "😂");
  // Pas d'emote : rien à montrer, réglage ou pas.
  assert.equal(emoteAMontrer(null, "moi", "moi", true), null);
  assert.equal(emoteAMontrer(null, "lea", "moi", false), null);
});

test("masquer les emotes des autres coupe aussi leur son, pas le mien", async () => {
  const { sonnerEmote } = await import("@/lib/figure/sons-d-emotes");
  const { writeMasquerEmotes } = await import("@/lib/settings");
  // Un faux navigateur : on compte les réveils du contexte audio, qui échouent
  // aussitôt — sonner s'arrête là, sans rien jouer.
  let reveils = 0;
  const store = new Map<string, string>();
  const avant = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
    AudioContext: class {
      constructor() {
        reveils++;
        throw new Error("pas de son ici");
      }
    },
  };
  try {
    writeMasquerEmotes(true);
    sonnerEmote("😂", false);
    assert.equal(reveils, 0, "l'emote d'une autre personne ne doit pas sonner");
    sonnerEmote("😂", true);
    assert.equal(reveils, 1, "la mienne sonne toujours");
    writeMasquerEmotes(false);
    sonnerEmote("😂", false);
    assert.equal(reveils, 2, "réglage éteint, celles des autres sonnent");
  } finally {
    (globalThis as { window?: unknown }).window = avant;
  }
});

// L'anti-martèlement : `peutEmettre` répondait toujours oui (un TODO resté
// depuis la 0.78.0), et un joueur qui tenait les touches 1 à 0 écrivait en base
// à chaque appui, avec un geste qui changeait plus vite qu'on ne le lit.
test("une première emote part toujours", () => {
  assert.equal(peutEmettre({}, "👍", 1_000_000), true);
  assert.equal(peutEmettre({ emote: null, emoteAtMs: null }, "👍", 1_000_000), true);
});

test("une autre emote attend l'écart entre deux emotes", () => {
  const t = 1_000_000;
  const avant = { emote: "👍", emoteAtMs: t };
  assert.equal(peutEmettre(avant, "😂", t + 100), false, "martelée à 100 ms");
  assert.equal(peutEmettre(avant, "😂", t + ECART_ENTRE_EMOTES_MS - 1), false);
  assert.equal(peutEmettre(avant, "😂", t + ECART_ENTRE_EMOTES_MS), true);
});

test("la même emote ne repart pas tant qu'elle est encore à l'écran", () => {
  const t = 1_000_000;
  const avant = { emote: "👍", emoteAtMs: t };
  assert.equal(peutEmettre(avant, "👍", t + ECART_ENTRE_EMOTES_MS), false, "relancée pendant qu'elle se joue");
  assert.equal(peutEmettre(avant, "👍", t + DUREE_DE_EMOTE_MS), true, "rejouée une fois finie");
});

test("une heure qui recule ne bloque pas les emotes", () => {
  // Une horloge réglée en arrière dateraient la précédente « dans le futur » :
  // mieux vaut laisser partir que bloquer pour des minutes.
  assert.equal(peutEmettre({ emote: "👍", emoteAtMs: 2_000_000 }, "😂", 1_000_000), true);
});
